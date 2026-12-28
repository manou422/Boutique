// ===================================================================
//  server.js — le serveur (« le back »)
// ===================================================================
//
//  Il fait trois choses :
//    1. il parle à MySQL : création des tables au démarrage, puis
//       lectures et écritures ;
//    2. il expose une API en /api/... (JSON) :
//         - publique : le catalogue, l'inscription à la liste d'attente ;
//         - admin    : tout le reste, derrière un mot de passe ;
//    3. en production, il sert le site Vue compilé (boutique/dist) et les
//       photos envoyées depuis l'espace admin (dossier uploads/).
//
//  Règle d'or : le navigateur ne touche jamais à la base. C'est ici, et
//  seulement ici, qu'on décide qui a le droit de faire quoi.
//
//  Réglages : fichier .env (voir .env.example).
const express = require('express')
const mysql = require('mysql2/promise')
const nodemailer = require('nodemailer')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const donneesExemple = require('./donnees-exemple.js')

const app = express()
// Sur alwaysdata, les visiteurs passent par des relais (proxys) : l'adresse
// vue par le serveur est celle d'un relais, la même pour tout le monde.
// Le relais d'alwaysdata met la vraie adresse du visiteur dans l'en-tête
// X-Real-IP (et efface celui qu'un visiteur enverrait lui-même) : on
// l'utilise comme req.ip, pour les limites anti-abus et « Ça m'intéresse ».
// En local, sans relais, l'en-tête est absent : req.ip reste l'adresse réelle.
app.use((req, res, next) => {
    const reelle = String(req.headers['x-real-ip'] || '').trim()
    if (reelle) Object.defineProperty(req, 'ip', { value: reelle, configurable: true })
    next()
})
// Alwaysdata impose le port (et l'adresse) via les variables PORT et IP.
const PORT = process.env.PORT || 3001
const IP = process.env.IP
const DOSSIER_SITE = path.join(__dirname, 'boutique', 'dist')
const DOSSIER_UPLOADS = path.join(__dirname, 'uploads')
fs.mkdirSync(DOSSIER_UPLOADS, { recursive: true })


// ===================================================================
//  Base de données
// ===================================================================
const DB_HOST = process.env.DB_HOST || 'localhost'
const db = mysql.createPool({
    host: DB_HOST,
    // MySQL 8 sur l'ordinateur (localhost) : après un redémarrage, il
    // demande d'aller chercher sa clé pour vérifier le mot de passe. Sans
    // risque quand la base est sur la même machine (aucun réseau traversé) ;
    // jamais autorisé pour une base distante.
    allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(DB_HOST),
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'boutique_couture',
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 5
})

// Crée les tables si elles n'existent pas, puis range les exemples si la
// base est vide. Appelée une fois, au démarrage.
async function initialiserBase() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS categories (
            id     INT AUTO_INCREMENT PRIMARY KEY,
            slug   VARCHAR(80)  NOT NULL UNIQUE,
            nom    VARCHAR(100) NOT NULL,
            intro  VARCHAR(255) NOT NULL DEFAULT '',
            ordre  INT          NOT NULL DEFAULT 0
        ) DEFAULT CHARSET = utf8mb4`)

    await db.query(`
        CREATE TABLE IF NOT EXISTS creations (
            id            INT AUTO_INCREMENT PRIMARY KEY,
            categorie_id  INT          NOT NULL,
            nom           VARCHAR(120) NOT NULL,
            description   TEXT         NOT NULL,
            prix          VARCHAR(30)  NOT NULL DEFAULT '',
            photo         VARCHAR(255) NULL,
            visible       TINYINT(1)   NOT NULL DEFAULT 1,
            ordre         INT          NOT NULL DEFAULT 0,
            cree_le       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (categorie_id) REFERENCES categories(id) ON DELETE RESTRICT
        ) DEFAULT CHARSET = utf8mb4`)

    await db.query(`
        CREATE TABLE IF NOT EXISTS liste_attente (
            id          INT AUTO_INCREMENT PRIMARY KEY,
            email       VARCHAR(254) NOT NULL UNIQUE,
            inscrit_le  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) DEFAULT CHARSET = utf8mb4`)

    // Chaque clic sur « Ça m'intéresse ». Le nom est recopié : si la
    // création est supprimée plus tard, l'historique reste lisible.
    await db.query(`
        CREATE TABLE IF NOT EXISTS interets (
            id            INT AUTO_INCREMENT PRIMARY KEY,
            creation_id   INT          NULL,
            nom_creation  VARCHAR(120) NOT NULL,
            clique_le     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (creation_id) REFERENCES creations(id) ON DELETE SET NULL
        ) DEFAULT CHARSET = utf8mb4`)

    // Quantité disponible de chaque création (ajoutée après coup : on
    // l'ajoute aux bases déjà existantes). 0 = vendue.
    await ajouterColonneSiAbsente('creations', 'stock', 'INT NOT NULL DEFAULT 1')

    // Lien de paiement PayPal de chaque création (vide = pas de paiement
    // en ligne pour cette pièce, seulement « Ça m'intéresse »).
    await ajouterColonneSiAbsente('creations', 'lien_paiement', 'VARCHAR(500) NULL')

    // Un seul clic « Ça m'intéresse » par adresse IP et par création :
    // l'adresse est gardée sous forme d'empreinte (HMAC), jamais en clair.
    await ajouterColonneSiAbsente('interets', 'ip_empreinte', 'CHAR(43) NULL')
    const [index] = await db.query(
        `SELECT 1 FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'interets' AND INDEX_NAME = 'un_clic_par_ip'`)
    if (!index.length) await db.query('ALTER TABLE interets ADD UNIQUE INDEX un_clic_par_ip (creation_id, ip_empreinte)')

    // Comptes des clientes (et de l'administratrice, reconnue à son e-mail :
    // ADMIN_EMAIL). Le mot de passe n'est jamais stocké : seulement son
    // empreinte scrypt. `version_session` augmente à chaque changement de
    // mot de passe : les anciennes connexions deviennent alors invalides.
    await db.query(`
        CREATE TABLE IF NOT EXISTS comptes (
            id               INT AUTO_INCREMENT PRIMARY KEY,
            email            VARCHAR(254) NOT NULL UNIQUE,
            prenom           VARCHAR(80)  NOT NULL DEFAULT '',
            mot_de_passe     VARCHAR(255) NULL,
            version_session  INT          NOT NULL DEFAULT 0,
            cree_le          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) DEFAULT CHARSET = utf8mb4`)

    await db.query(`
        CREATE TABLE IF NOT EXISTS favoris_comptes (
            compte_id    INT      NOT NULL,
            creation_id  INT      NOT NULL,
            ajoute_le    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (compte_id, creation_id),
            FOREIGN KEY (compte_id) REFERENCES comptes(id) ON DELETE CASCADE,
            FOREIGN KEY (creation_id) REFERENCES creations(id) ON DELETE CASCADE
        ) DEFAULT CHARSET = utf8mb4`)

    // Liens « mot de passe oublié » : seule l'empreinte du jeton est gardée,
    // valable une heure, utilisable une seule fois.
    await db.query(`
        CREATE TABLE IF NOT EXISTS reinitialisations (
            id          INT AUTO_INCREMENT PRIMARY KEY,
            compte_id   INT      NOT NULL,
            jeton_hash  CHAR(64) NOT NULL UNIQUE,
            expire_le   DATETIME NOT NULL,
            FOREIGN KEY (compte_id) REFERENCES comptes(id) ON DELETE CASCADE
        ) DEFAULT CHARSET = utf8mb4`)

    // Textes du site modifiables depuis l'admin (pour l'instant : la page
    // « À propos »), rangés en JSON sous une clé.
    await db.query(`
        CREATE TABLE IF NOT EXISTS textes (
            cle     VARCHAR(40) PRIMARY KEY,
            valeur  TEXT        NOT NULL
        ) DEFAULT CHARSET = utf8mb4`)

    // Les photos de chaque création, dans l'ordre. La première est la photo
    // principale : elle est aussi recopiée dans creations.photo (vignettes).
    await db.query(`
        CREATE TABLE IF NOT EXISTS photos_creations (
            id           INT AUTO_INCREMENT PRIMARY KEY,
            creation_id  INT          NOT NULL,
            chemin       VARCHAR(255) NOT NULL,
            ordre        INT          NOT NULL DEFAULT 0,
            FOREIGN KEY (creation_id) REFERENCES creations(id) ON DELETE CASCADE
        ) DEFAULT CHARSET = utf8mb4`)
    // Créations d'avant les photos multiples : leur photo unique devient
    // la première de leur liste.
    await db.query(`
        INSERT INTO photos_creations (creation_id, chemin, ordre)
        SELECT c.id, c.photo, 0 FROM creations c
        WHERE c.photo IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM photos_creations p WHERE p.creation_id = c.id)`)

    const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM categories')
    if (n > 0) return

    console.log('Base vide : ajout des créations d\'exemple.')
    for (const [i, cat] of donneesExemple.entries()) {
        const [r] = await db.query(
            'INSERT INTO categories (slug, nom, intro, ordre) VALUES (?, ?, ?, ?)',
            [await slugLibre(cat.nom), cat.nom, cat.intro, i])
        for (const [j, c] of cat.creations.entries()) {
            await db.query(
                'INSERT INTO creations (categorie_id, nom, description, prix, ordre) VALUES (?, ?, ?, ?, ?)',
                [r.insertId, c.nom, c.description, c.prix, j])
        }
    }
}

// Ajoute une colonne à une table existante si elle n'y est pas encore
// (MySQL 8 ne connaît pas « ADD COLUMN IF NOT EXISTS », MariaDB si : on
// passe donc par information_schema, qui marche partout).
async function ajouterColonneSiAbsente(table, colonne, definition) {
    const [lignes] = await db.query(
        `SELECT 1 FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`, [table, colonne])
    if (!lignes.length) await db.query(`ALTER TABLE ${table} ADD COLUMN ${colonne} ${definition}`)
}

// « Tote bags » → « tote-bags » : l'adresse d'une catégorie (/creations/tote-bags).
function slugifier(texte) {
    return texte.normalize('NFD').replace(/[̀-ͯ]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'categorie'
}

// Un slug pas encore pris (ajoute -2, -3… si besoin). `saufId` : la
// catégorie qu'on renomme, qui peut garder le sien.
async function slugLibre(nom, saufId = 0) {
    const base = slugifier(nom)
    for (let i = 1; ; i++) {
        const essai = i === 1 ? base : `${base}-${i}`
        const [lignes] = await db.query('SELECT id FROM categories WHERE slug = ? AND id <> ?', [essai, saufId])
        if (!lignes.length) return essai
    }
}


// ===================================================================
//  Petits outils
// ===================================================================
const jsonPetit = express.json({ limit: '4kb' })
const jsonPhoto = express.json({ limit: '24mb' })  // jusqu'à 8 photos réduites (~1 Mo chacune au plus)

// Enveloppe une route async : une erreur imprévue devient une réponse 500
// au lieu de faire tomber le serveur.
const route = (fn) => (req, res, next) => fn(req, res, next).catch((err) => {
    console.error(err)
    res.status(500).json({ ok: false, message: 'Erreur du serveur, réessayez plus tard.' })
})

const erreur = (res, code, message) => res.status(code).json({ ok: false, message })

// Nettoie un texte reçu : chaîne, sans espaces autour, longueur bornée.
const texte = (valeur, max) => String(valeur ?? '').trim().slice(0, max)

function emailValide(email) {
    return email.length <= 254 && /^[^\s@,;"]+@[^\s@,;"]+\.[^\s@,;"]+$/.test(email)
}


// ===================================================================
//  Envoi d'e-mails (liens « mot de passe oublié »)
// ===================================================================
//  Réglages lus dans le .env :
//    MAIL_MODE          'sendmail' (sur alwaysdata, sans identifiants),
//                       'smtp' (serveur distant) ou 'console' (affiche
//                       l'e-mail dans le terminal, pour tester) ;
//    NOTIFICATION_EMAIL l'adresse de l'atelier (compte admin par défaut) ;
//    MAIL_FROM          l'expéditeur affiché ;
//    SITE_URL           l'adresse publique, pour les liens des e-mails.
const MAIL_MODE = process.env.MAIL_MODE || ''
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || ''
const MAIL_FROM = process.env.MAIL_FROM || 'ManuCreaCouture <noreply@couture.alwaysdata.net>'
const SITE_URL = (process.env.SITE_URL || 'https://couture.alwaysdata.net').replace(/\/$/, '')

let transport = null
if (MAIL_MODE === 'sendmail') {
    transport = nodemailer.createTransport({
        sendmail: true, newline: 'unix', path: process.env.SENDMAIL_PATH || '/usr/sbin/sendmail'
    })
} else if (MAIL_MODE === 'smtp') {
    transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: String(process.env.SMTP_SECURE) === 'true',
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
        // Un serveur mail injoignable ne doit pas bloquer indéfiniment.
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
    })
} else if (MAIL_MODE === 'console') {
    transport = nodemailer.createTransport({ jsonTransport: true })
}
if (!transport || !NOTIFICATION_EMAIL) {
    console.warn('⚠ Envoi d\'e-mails désactivé (MAIL_MODE ou NOTIFICATION_EMAIL absent du .env) : « mot de passe oublié » ne fonctionnera pas.')
}

// Envoi tolérant : un e-mail qui échoue ne gêne jamais la visiteuse.
// Sans destinataire précisé, l'e-mail part à l'atelier (NOTIFICATION_EMAIL).
async function envoyerMail(sujet, texte, destinataire = NOTIFICATION_EMAIL) {
    if (!transport || !destinataire) return false
    try {
        const info = await transport.sendMail({ from: MAIL_FROM, to: destinataire, subject: sujet, text: texte })
        if (MAIL_MODE === 'console') console.log('✉ E-mail (mode console) à ' + destinataire + ' :\n' + JSON.parse(info.message).subject + '\n' + JSON.parse(info.message).text)
        return true
    } catch (e) {
        console.error('Envoi de la notification échoué :', e.message)
        return false
    }
}


// ===================================================================
//  Paiement PayPal (liens)
// ===================================================================
// Chaque création peut avoir un lien de paiement créé dans le compte
// PayPal (bouton « Acheter maintenant », lien paypal.me…). Le site se
// contente d'ouvrir ce lien : seuls les liens en https vers PayPal sont
// acceptés, pour qu'un lien piégé ne puisse pas se glisser sur le site.
const DOMAINES_PAYPAL = ['paypal.com', 'paypal.me']

// Renvoie { lien } (null si vide) ou { message } si le lien est refusé.
function lireLienPaypal(valeur) {
    const brut = texte(valeur, 500)
    if (!brut) return { lien: null }
    let url
    try { url = new URL(brut) } catch { url = null }
    const hote = url?.hostname.toLowerCase() || ''
    const domaineOk = DOMAINES_PAYPAL.some(d => hote === d || hote.endsWith('.' + d))
    if (!url || url.protocol !== 'https:' || !domaineOk) {
        return { message: 'Le lien de paiement doit être une adresse PayPal commençant par https:// (paypal.com ou paypal.me).' }
    }
    return { lien: url.href }
}


// ===================================================================
//  Photos
// ===================================================================
// Le navigateur réduit la photo puis l'envoie en JPEG, sous forme
// « data:image/jpeg;base64,… ». On vérifie que c'est bien un JPEG avant
// de l'écrire sous un nom aléatoire : le nom choisi par l'internaute
// n'est jamais utilisé.
function enregistrerPhoto(dataUrl) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '')
    if (!m) return null
    const octets = Buffer.from(m[1], 'base64')
    if (octets.length < 100 || octets.length > 5 * 1024 * 1024) return null
    if (octets[0] !== 0xFF || octets[1] !== 0xD8 || octets[2] !== 0xFF) return null
    const nom = crypto.randomBytes(12).toString('hex') + '.jpg'
    fs.writeFileSync(path.join(DOSSIER_UPLOADS, nom), octets)
    return '/uploads/' + nom
}

// Supprime une photo du dossier uploads (et seulement de là).
function supprimerPhoto(chemin) {
    if (!chemin || !chemin.startsWith('/uploads/')) return
    fs.unlink(path.join(DOSSIER_UPLOADS, path.basename(chemin)), () => {})
}

// Prix : « 10 » → « 10 € », « 12.5 » → « 12,50 € », « 10 € » reste tel quel.
// Un texte qui ne finit pas par un nombre (« sur devis ») est gardé tel quel.
function formaterPrix(prix) {
    let p = String(prix ?? '').trim().replace(/\s*(€|\beur(os?)?)$/i, '').trim()
    if (!p) return ''
    if (/^\d+([.,]\d{1,2})?$/.test(p)) {
        const [entier, decimales] = p.replace('.', ',').split(',')
        p = decimales ? `${entier},${decimales.padEnd(2, '0')}` : entier
    }
    return /\d$/.test(p) ? p + ' €' : p
}

const MAX_PHOTOS = 8

// Toutes les photos, rangées par création : Map(id → [chemin, …]).
async function photosParCreation() {
    const [lignes] = await db.query('SELECT creation_id, chemin FROM photos_creations ORDER BY ordre, id')
    const parCreation = new Map()
    for (const l of lignes) {
        if (!parCreation.has(l.creation_id)) parCreation.set(l.creation_id, [])
        parCreation.get(l.creation_id).push(l.chemin)
    }
    return parCreation
}

async function photosDe(creationId) {
    const [lignes] = await db.query('SELECT chemin FROM photos_creations WHERE creation_id = ? ORDER BY ordre, id', [creationId])
    return lignes.map(l => l.chemin)
}

// Lit la liste de photos envoyée par le formulaire, dans l'ordre voulu :
// chaque élément est { chemin } (photo déjà enregistrée de cette création,
// gardée) ou { nouvelle: dataUrl } (photo ajoutée, écrite ici sur disque).
// Renvoie { chemins } ou { message } (rien n'est alors laissé sur disque).
function lirePhotos(liste, actuelles) {
    if (!Array.isArray(liste)) return { message: 'Liste de photos illisible.' }
    if (liste.length > MAX_PHOTOS) return { message: `${MAX_PHOTOS} photos au maximum par création.` }
    const chemins = []
    const ecrites = []
    for (const p of liste) {
        if (p?.chemin && actuelles.includes(p.chemin)) {
            if (!chemins.includes(p.chemin)) chemins.push(p.chemin)
        } else if (p?.nouvelle) {
            const chemin = enregistrerPhoto(p.nouvelle)
            if (!chemin) {
                ecrites.forEach(supprimerPhoto)
                return { message: 'Une photo n\'a pas pu être enregistrée (JPEG de 5 Mo maximum).' }
            }
            chemins.push(chemin)
            ecrites.push(chemin)
        }
    }
    return { chemins }
}

// Range les photos d'une création, et recopie la première dans
// creations.photo.
async function rangerPhotos(creationId, chemins) {
    await db.query('DELETE FROM photos_creations WHERE creation_id = ?', [creationId])
    for (const [k, chemin] of chemins.entries()) {
        await db.query('INSERT INTO photos_creations (creation_id, chemin, ordre) VALUES (?, ?, ?)', [creationId, chemin, k])
    }
    await db.query('UPDATE creations SET photo = ? WHERE id = ?', [chemins[0] ?? null, creationId])
}


// ===================================================================
//  Connexion admin
// ===================================================================
//  Une seule administratrice, dont le mot de passe est dans .env
//  (ADMIN_MOT_DE_PASSE). À la connexion, le serveur renvoie un jeton
//  signé valable 7 jours, que le navigateur renvoie ensuite dans l'en-tête
//  « Authorization: Bearer … ». Le contenu du jeton (sa date d'expiration)
//  n'est pas secret ; c'est la signature, impossible à refaire sans
//  SESSION_SECRET, qui le rend infalsifiable.
const SESSION_SECRET = process.env.SESSION_SECRET || (() => {
    console.warn('⚠ SESSION_SECRET absent du .env : les connexions admin seront perdues à chaque redémarrage.')
    return crypto.randomBytes(32).toString('hex')
})()
const DUREE_SESSION = 7 * 24 * 3600 * 1000

const signer = (donnees) => crypto.createHmac('sha256', SESSION_SECRET).update(donnees).digest('base64url')

// `contenu` : { admin: true } pour la connexion par mot de passe de l'atelier,
// { id, v } pour un compte (v = version_session du compte).
function creerJeton(contenu, duree = DUREE_SESSION) {
    const donnees = Buffer.from(JSON.stringify({ ...contenu, exp: Date.now() + duree })).toString('base64url')
    return `${donnees}.${signer(donnees)}`
}

// Renvoie le contenu du jeton s'il est authentique et non expiré, sinon null.
function lireJeton(jeton) {
    const [donnees, signature] = String(jeton || '').split('.')
    if (!donnees || !signature) return null
    const attendue = Buffer.from(signer(donnees))
    const recue = Buffer.from(signature)
    if (attendue.length !== recue.length || !crypto.timingSafeEqual(attendue, recue)) return null
    try {
        const contenu = JSON.parse(Buffer.from(donnees, 'base64url').toString())
        return contenu.exp > Date.now() ? contenu : null
    } catch { return null }
}

// L'adresse du compte administrateur (par défaut, celle des notifications).
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || NOTIFICATION_EMAIL).trim().toLowerCase()

// Qui fait la requête ? null (personne), ou { id, email, prenom, admin }.
// Pour un compte, on relit la base à chaque fois : un compte supprimé ou
// un mot de passe changé coupe aussitôt les anciennes connexions.
async function lireSession(req) {
    const contenu = lireJeton((req.headers.authorization || '').replace(/^Bearer /, ''))
    if (!contenu) return null
    if (!contenu.id) return contenu.admin === true ? { id: null, email: null, prenom: '', admin: true } : null
    const [[c]] = await db.query('SELECT id, email, prenom, version_session FROM comptes WHERE id = ?', [contenu.id])
    if (!c || c.version_session !== contenu.v) return null
    return { id: c.id, email: c.email, prenom: c.prenom, admin: !!ADMIN_EMAIL && c.email === ADMIN_EMAIL }
}

// Comparaison en temps constant : ne révèle pas, par sa durée, combien de
// caractères du mot de passe étaient justes.
function motDePasseCorrect(propose) {
    const attendu = process.env.ADMIN_MOT_DE_PASSE || ''
    const a = crypto.createHash('sha256').update(attendu).digest()
    const b = crypto.createHash('sha256').update(String(propose || '')).digest()
    return attendu.length > 0 && crypto.timingSafeEqual(a, b)
}

// Anti-essais en rafale : 5 échecs par adresse IP → 15 minutes de pause.
const echecs = new Map()
function tropDEssais(ip) {
    const e = echecs.get(ip)
    if (!e) return false
    if (Date.now() - e.debut > 15 * 60 * 1000) { echecs.delete(ip); return false }
    return e.nombre >= 5
}
function noterEchec(ip) {
    const e = echecs.get(ip)
    if (!e || Date.now() - e.debut > 15 * 60 * 1000) echecs.set(ip, { nombre: 1, debut: Date.now() })
    else e.nombre++
}

// Le garde posé devant toutes les routes /api/admin (sauf la connexion).
const adminSeulement = route(async (req, res, next) => {
    const session = await lireSession(req)
    if (!session?.admin) return erreur(res, 401, 'Session expirée, reconnectez-vous.')
    req.session = session
    next()
})

app.post('/api/admin/connexion', jsonPetit, (req, res) => {
    if (!process.env.ADMIN_MOT_DE_PASSE) {
        return erreur(res, 503, "L'espace admin n'est pas configuré (ADMIN_MOT_DE_PASSE manquant dans .env).")
    }
    if (tropDEssais(req.ip)) return erreur(res, 429, 'Trop d\'essais. Réessayez dans 15 minutes.')
    if (!motDePasseCorrect(req.body?.motDePasse)) {
        noterEchec(req.ip)
        return erreur(res, 401, 'Mot de passe incorrect.')
    }
    echecs.delete(req.ip)
    res.json({ ok: true, jeton: creerJeton({ admin: true }) })
})


// ===================================================================
//  API publique
// ===================================================================

// Le catalogue : catégories (dans l'ordre) et leurs créations visibles.
// Les catégories sans aucune création visible ne sont pas montrées.
// Page « À propos » : une introduction et trois blocs (titre + texte).
// Texte brut seulement (affiché tel quel, jamais comme du HTML) ; les
// retours à la ligne sont gardés. Tant que l'atelier n'a rien modifié,
// c'est ce texte par défaut qui s'affiche.
const APROPOS_DEFAUT = {
    intro: "Chaque pièce de ManuCreaCouture est imaginée, coupée et cousue à la main, dans mon petit atelier. Pas d'usine, pas de stock immense : juste du temps, du soin et l'envie de créer des objets qui durent.",
    valeurs: [
        { titre: 'Fait main', texte: 'Du patron à la dernière couture, tout est réalisé à la main.' },
        { titre: 'Tissus choisis', texte: 'Lin, coton, gaze… sélectionnés pour leur douceur et leur tenue, souvent issus de fins de rouleaux. La plupart viennent du Marché Saint-Pierre, à Paris.' },
        { titre: 'Petites séries', texte: "Quelques exemplaires par modèle : quand c'est parti, c'est parti !" }
    ]
}
async function lireAPropos() {
    const [[l]] = await db.query("SELECT valeur FROM textes WHERE cle = 'apropos'")
    if (!l) return APROPOS_DEFAUT
    try { return JSON.parse(l.valeur) } catch { return APROPOS_DEFAUT }
}
app.get('/api/textes/apropos', route(async (req, res) => {
    res.json({ ok: true, apropos: await lireAPropos() })
}))

app.get('/api/catalogue', route(async (req, res) => {
    const [categories] = await db.query('SELECT id, slug, nom, intro FROM categories ORDER BY ordre, id')
    const [lignes] = await db.query(
        'SELECT id, categorie_id, nom, description, prix, photo, stock, lien_paiement FROM creations WHERE visible = 1 ORDER BY ordre, id')
    // Le stock exact n'est pas dévoilé : seulement « vendu ». Le lien
    // PayPal n'est donné que pour une pièce encore disponible.
    const photos = await photosParCreation()
    const creations = lignes.map(({ stock, lien_paiement, ...c }) => ({
        ...c,
        prix: formaterPrix(c.prix),
        photos: photos.get(c.id) || [],
        vendu: stock <= 0,
        lien_paiement: stock > 0 ? lien_paiement : null
    }))
    const resultat = categories
        .map(cat => ({ ...cat, creations: creations.filter(c => c.categorie_id === cat.id) }))
        .filter(cat => cat.creations.length)
    res.json({ ok: true, categories: resultat })
}))

// Liste d'attente. `site_web` est un champ piège : seul un robot le remplit.
app.post('/api/inscription', jsonPetit, route(async (req, res) => {
    if (req.body?.site_web) return res.json({ ok: true })
    const email = texte(req.body?.email, 300).toLowerCase()
    if (!emailValide(email)) return erreur(res, 400, 'Cette adresse e-mail ne semble pas valide.')
    // INSERT IGNORE : déjà inscrit → rien ne se passe, et on répond oui.
    await db.query('INSERT IGNORE INTO liste_attente (email) VALUES (?)', [email])
    res.json({ ok: true })
}))

// Clic sur « Ça m'intéresse » : on l'enregistre (onglet Intérêts de
// l'admin), sans envoyer d'e-mail. Une même adresse IP ne compte qu'une
// fois par création, pour toujours (jusqu'à « Tout effacer » dans l'admin).
// L'IP n'est pas stockée : seulement une empreinte HMAC, impossible à
// retourner en adresse.
const empreinteIp = (ip) => crypto.createHmac('sha256', SESSION_SECRET).update('interet|' + ip).digest('base64url')

app.post('/api/interet', jsonPetit, route(async (req, res) => {
    const id = parseInt(req.body?.creation_id)
    const [[c]] = await db.query(
        'SELECT id, nom FROM creations WHERE id = ? AND visible = 1', [id])
    if (!c) return erreur(res, 404, 'Création introuvable.')
    // Les clics de l'atelier (compte admin connecté) ne sont pas comptés.
    if ((await lireSession(req))?.admin) return res.json({ ok: true })

    // INSERT IGNORE : cette IP a déjà cliqué sur cette création → rien
    // n'est ajouté (index unique), et on répond oui quand même.
    await db.query('INSERT IGNORE INTO interets (creation_id, nom_creation, ip_empreinte) VALUES (?, ?, ?)',
        [c.id, c.nom, empreinteIp(req.ip)])
    res.json({ ok: true })
}))


// ===================================================================
//  Comptes : inscription, connexion, mot de passe oublié, favoris
// ===================================================================
const scrypt = require('util').promisify(crypto.scrypt)
const DUREE_SESSION_COMPTE = 30 * 24 * 3600 * 1000      // 30 jours
const MOT_DE_PASSE_MIN = 8

// Empreinte « scrypt$sel$empreinte » : le mot de passe lui-même n'est
// jamais enregistré, et deux mots de passe identiques donnent des
// empreintes différentes grâce au sel.
async function empreinte(motDePasse) {
    const sel = crypto.randomBytes(16)
    const h = await scrypt(String(motDePasse), sel, 64)
    return `scrypt$${sel.toString('hex')}$${h.toString('hex')}`
}

async function verifierMotDePasse(motDePasse, stockee) {
    const [algo, sel, attendu] = String(stockee || '').split('$')
    if (algo !== 'scrypt' || !sel || !attendu) {
        // Pas de mot de passe : on calcule quand même, pour que la réponse
        // prenne le même temps (on ne trahit pas quels e-mails ont un compte).
        await scrypt(String(motDePasse), 'leurre', 64)
        return false
    }
    const h = await scrypt(String(motDePasse), Buffer.from(sel, 'hex'), 64)
    const a = Buffer.from(attendu, 'hex')
    return a.length === h.length && crypto.timingSafeEqual(a, h)
}

const controleMotDePasse = (mdp) =>
    typeof mdp !== 'string' || mdp.length < MOT_DE_PASSE_MIN ? `Le mot de passe doit faire au moins ${MOT_DE_PASSE_MIN} caractères.`
    : mdp.length > 200 ? 'Ce mot de passe est trop long.'
    : null

// Limiteur simple, par clé (IP ou e-mail) : au plus `max` fois par `duree` ms.
function limiteur(max, duree) {
    const compteurs = new Map()
    return {
        bloque(cle) {
            const c = compteurs.get(cle)
            if (c && Date.now() - c.debut > duree) { compteurs.delete(cle); return false }
            return !!c && c.nombre >= max
        },
        noter(cle) {
            const c = compteurs.get(cle)
            if (!c || Date.now() - c.debut > duree) compteurs.set(cle, { nombre: 1, debut: Date.now() })
            else c.nombre++
            if (compteurs.size > 10000) compteurs.clear()   // garde-fou mémoire
        },
        effacer(cle) { compteurs.delete(cle) }
    }
}
const limiteConnexion = limiteur(10, 15 * 60 * 1000)     // 10 échecs / 15 min / IP
const limiteInscription = limiteur(10, 3600 * 1000)      // 10 comptes / heure / IP
const limiteOubliIp = limiteur(5, 3600 * 1000)           // 5 demandes / heure / IP
const limiteOubliEmail = limiteur(3, 3600 * 1000)        // 3 e-mails / heure / adresse

const reponseCompte = (c) => ({ email: c.email, prenom: c.prenom, admin: !!ADMIN_EMAIL && c.email === ADMIN_EMAIL })
const jetonCompte = (c) => creerJeton({ id: c.id, v: c.version_session }, DUREE_SESSION_COMPTE)

// Garde des routes /api/compte/... réservées aux personnes connectées.
const compteSeulement = route(async (req, res, next) => {
    const session = await lireSession(req)
    if (!session?.id) return erreur(res, 401, 'Session expirée, reconnectez-vous.')
    req.session = session
    next()
})

app.post('/api/compte/inscription', jsonPetit, route(async (req, res) => {
    if (req.body?.site_web) return erreur(res, 400, 'Inscription refusée.')   // champ piège à robots
    const email = texte(req.body?.email, 300).toLowerCase()
    const prenom = texte(req.body?.prenom, 80)
    const motDePasse = req.body?.motDePasse
    if (!emailValide(email)) return erreur(res, 400, 'Cette adresse e-mail ne semble pas valide.')
    const probleme = controleMotDePasse(motDePasse)
    if (probleme) return erreur(res, 400, probleme)
    // L'adresse de l'atelier ne s'inscrit pas : son compte s'ouvre seulement
    // par le lien « mot de passe oublié », reçu dans sa boîte mail. Personne
    // d'autre ne peut ainsi se créer un compte admin à son nom.
    if (ADMIN_EMAIL && email === ADMIN_EMAIL) {
        return erreur(res, 400, 'Cette adresse est celle de l\'atelier : utilisez « Mot de passe oublié » pour ouvrir votre compte.')
    }
    if (limiteInscription.bloque(req.ip)) return erreur(res, 429, 'Trop d\'inscriptions depuis cet appareil. Réessayez plus tard.')

    const [r] = await db.query('INSERT IGNORE INTO comptes (email, prenom, mot_de_passe) VALUES (?, ?, ?)',
        [email, prenom, await empreinte(motDePasse)])
    if (!r.affectedRows) return erreur(res, 409, 'Un compte existe déjà avec cette adresse. Connectez-vous, ou utilisez « Mot de passe oublié ».')
    limiteInscription.noter(req.ip)

    const compte = { id: r.insertId, email, prenom, version_session: 0 }
    res.json({ ok: true, jeton: jetonCompte(compte), compte: reponseCompte(compte) })
}))

app.post('/api/compte/connexion', jsonPetit, route(async (req, res) => {
    if (limiteConnexion.bloque(req.ip)) return erreur(res, 429, 'Trop d\'essais. Réessayez dans 15 minutes.')
    const email = texte(req.body?.email, 300).toLowerCase()
    const [[c]] = await db.query('SELECT * FROM comptes WHERE email = ?', [email])
    if (!(await verifierMotDePasse(req.body?.motDePasse, c?.mot_de_passe))) {
        limiteConnexion.noter(req.ip)
        return erreur(res, 401, 'E-mail ou mot de passe incorrect.')
    }
    limiteConnexion.effacer(req.ip)
    res.json({ ok: true, jeton: jetonCompte(c), compte: reponseCompte(c) })
}))

// Toujours la même réponse, que l'adresse ait un compte ou non : le
// formulaire ne permet pas de savoir qui est inscrit.
app.post('/api/compte/oubli', jsonPetit, route(async (req, res) => {
    const email = texte(req.body?.email, 300).toLowerCase()
    if (!emailValide(email)) return erreur(res, 400, 'Cette adresse e-mail ne semble pas valide.')
    if (limiteOubliIp.bloque(req.ip)) return erreur(res, 429, 'Trop de demandes. Réessayez dans une heure.')
    limiteOubliIp.noter(req.ip)
    res.json({ ok: true })

    // La suite se fait après la réponse (même durée de réponse pour tous).
    if (limiteOubliEmail.bloque(email)) return
    limiteOubliEmail.noter(email)
    let [[c]] = await db.query('SELECT id, prenom FROM comptes WHERE email = ?', [email])
    if (!c && ADMIN_EMAIL && email === ADMIN_EMAIL) {
        // Première fois pour l'atelier : le compte admin est créé ici, sans
        // mot de passe ; il sera choisi en suivant le lien de l'e-mail.
        const [r] = await db.query('INSERT IGNORE INTO comptes (email) VALUES (?)', [email])
        c = { id: r.insertId, prenom: '' }
    }
    if (!c?.id) return

    const jeton = crypto.randomBytes(32).toString('base64url')
    const hash = crypto.createHash('sha256').update(jeton).digest('hex')
    await db.query('DELETE FROM reinitialisations WHERE compte_id = ? OR expire_le < NOW()', [c.id])
    await db.query('INSERT INTO reinitialisations (compte_id, jeton_hash, expire_le) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
        [c.id, hash])
    envoyerMail('Choisir un nouveau mot de passe — ManuCreaCouture',
`Bonjour${c.prenom ? ' ' + c.prenom : ''},

Pour choisir un nouveau mot de passe sur le site ManuCreaCouture,
ouvrez ce lien (valable une heure, une seule fois) :

${SITE_URL}/nouveau-mot-de-passe?jeton=${jeton}

Si vous n'avez rien demandé, ignorez simplement cet e-mail :
votre mot de passe actuel reste valable.

— ManuCreaCouture`, email)
}))

app.post('/api/compte/reinitialiser', jsonPetit, route(async (req, res) => {
    const probleme = controleMotDePasse(req.body?.motDePasse)
    if (probleme) return erreur(res, 400, probleme)
    const hash = crypto.createHash('sha256').update(texte(req.body?.jeton, 200)).digest('hex')
    const [[r]] = await db.query('SELECT compte_id FROM reinitialisations WHERE jeton_hash = ? AND expire_le > NOW()', [hash])
    if (!r) return erreur(res, 400, 'Ce lien n\'est plus valable. Refaites une demande « Mot de passe oublié ».')

    await db.query('DELETE FROM reinitialisations WHERE compte_id = ?', [r.compte_id])
    // Nouvelle version de session : les connexions ouvertes ailleurs sont coupées.
    await db.query('UPDATE comptes SET mot_de_passe = ?, version_session = version_session + 1 WHERE id = ?',
        [await empreinte(req.body.motDePasse), r.compte_id])
    const [[c]] = await db.query('SELECT * FROM comptes WHERE id = ?', [r.compte_id])
    res.json({ ok: true, jeton: jetonCompte(c), compte: reponseCompte(c) })
}))

// Qui suis-je ? (sert aussi à la connexion admin par mot de passe)
app.get('/api/compte', route(async (req, res) => {
    const session = await lireSession(req)
    if (!session) return erreur(res, 401, 'Non connectée.')
    res.json({ ok: true, compte: { email: session.email, prenom: session.prenom, admin: session.admin } })
}))

app.put('/api/compte/mot-de-passe', jsonPetit, compteSeulement, route(async (req, res) => {
    const [[c]] = await db.query('SELECT * FROM comptes WHERE id = ?', [req.session.id])
    if (!(await verifierMotDePasse(req.body?.actuel, c.mot_de_passe))) return erreur(res, 400, 'Le mot de passe actuel est incorrect.')
    const probleme = controleMotDePasse(req.body?.nouveau)
    if (probleme) return erreur(res, 400, probleme)
    await db.query('UPDATE comptes SET mot_de_passe = ?, version_session = version_session + 1 WHERE id = ?',
        [await empreinte(req.body.nouveau), c.id])
    res.json({ ok: true, jeton: jetonCompte({ ...c, version_session: c.version_session + 1 }) })
}))

app.delete('/api/compte', jsonPetit, compteSeulement, route(async (req, res) => {
    const [[c]] = await db.query('SELECT * FROM comptes WHERE id = ?', [req.session.id])
    if (!(await verifierMotDePasse(req.body?.motDePasse, c.mot_de_passe))) return erreur(res, 400, 'Mot de passe incorrect.')
    await db.query('DELETE FROM comptes WHERE id = ?', [c.id])   // favoris effacés avec (ON DELETE CASCADE)
    res.json({ ok: true })
}))

// Favoris du compte : la liste complète, dans l'ordre d'ajout.
app.get('/api/compte/favoris', compteSeulement, route(async (req, res) => {
    const [lignes] = await db.query(
        'SELECT creation_id FROM favoris_comptes WHERE compte_id = ? ORDER BY ajoute_le, creation_id', [req.session.id])
    res.json({ ok: true, favoris: lignes.map(l => l.creation_id) })
}))

// Ajouter un favori (une création visible) / le retirer.
app.post('/api/compte/favoris/:id', compteSeulement, route(async (req, res) => {
    const [r] = await db.query(
        'INSERT IGNORE INTO favoris_comptes (compte_id, creation_id) SELECT ?, id FROM creations WHERE id = ? AND visible = 1',
        [req.session.id, parseInt(req.params.id)])
    if (!r.affectedRows) {
        const [[existe]] = await db.query('SELECT 1 FROM creations WHERE id = ? AND visible = 1', [parseInt(req.params.id)])
        if (!existe) return erreur(res, 404, 'Création introuvable.')
    }
    res.json({ ok: true })
}))

app.delete('/api/compte/favoris/:id', compteSeulement, route(async (req, res) => {
    await db.query('DELETE FROM favoris_comptes WHERE compte_id = ? AND creation_id = ?', [req.session.id, parseInt(req.params.id)])
    res.json({ ok: true })
}))


// ===================================================================
//  API admin — tout ce qui suit exige d'être connectée
// ===================================================================
app.use('/api/admin', adminSeulement)

// Tout le catalogue, créations masquées et catégories vides comprises.
app.get('/api/admin/catalogue', route(async (req, res) => {
    const [categories] = await db.query('SELECT id, slug, nom, intro FROM categories ORDER BY ordre, id')
    const [creations] = await db.query(
        `SELECT id, categorie_id, nom, description, prix, photo, visible, stock, lien_paiement,
                (SELECT COUNT(*) FROM favoris_comptes f WHERE f.creation_id = creations.id) AS favoris
         FROM creations ORDER BY ordre, id`)
    const photos = await photosParCreation()
    res.json({
        ok: true,
        categories: categories.map(cat => ({
            ...cat,
            creations: creations.filter(c => c.categorie_id === cat.id)
                .map(c => ({ ...c, prix: formaterPrix(c.prix), visible: !!c.visible, photos: photos.get(c.id) || [] }))
        }))
    })
}))

// ---------- Créations ----------

// Lit et vérifie les champs d'une création envoyés par le formulaire.
async function lireCreation(body) {
    const champs = {
        nom: texte(body.nom, 120),
        description: texte(body.description, 2000),
        prix: formaterPrix(texte(body.prix, 27)),   // 27 + « € » ≤ 30
        categorie_id: parseInt(body.categorie_id),
        visible: body.visible === false ? 0 : 1,
        // Quantité disponible : entre 0 (vendue) et 999 ; 1 par défaut.
        stock: Math.min(999, Math.max(0, Number.isInteger(parseInt(body.stock)) ? parseInt(body.stock) : 1))
    }
    if (!champs.nom) return { message: 'Le nom est obligatoire.' }
    // Prix : un nombre seulement (« 12 » ou « 12,50 »), ou rien.
    if (champs.prix && !/^\d+(,\d{2})? €$/.test(champs.prix)) {
        return { message: 'Le prix ne doit contenir que des chiffres (virgule pour les centimes), ex. 12 ou 12,50.' }
    }
    const paypal = lireLienPaypal(body.lien_paiement)
    if (paypal.message) return { message: paypal.message }
    champs.lien_paiement = paypal.lien
    const [cat] = await db.query('SELECT id FROM categories WHERE id = ?', [champs.categorie_id])
    if (!cat.length) return { message: 'Choisissez une catégorie.' }
    return { champs }
}

const ordreSuivant = async (categorieId) => {
    const [[{ max }]] = await db.query('SELECT MAX(ordre) AS max FROM creations WHERE categorie_id = ?', [categorieId])
    return (max ?? -1) + 1
}

app.post('/api/admin/creations', jsonPhoto, route(async (req, res) => {
    const { champs, message } = await lireCreation(req.body || {})
    if (message) return erreur(res, 400, message)
    const photos = lirePhotos(req.body.photos ?? [], [])
    if (photos.message) return erreur(res, 400, photos.message)
    champs.ordre = await ordreSuivant(champs.categorie_id)
    const [r] = await db.query('INSERT INTO creations SET ?', [champs])
    await rangerPhotos(r.insertId, photos.chemins)
    res.json({ ok: true, id: r.insertId })
}))

app.put('/api/admin/creations/:id', jsonPhoto, route(async (req, res) => {
    const [[actuelle]] = await db.query('SELECT * FROM creations WHERE id = ?', [req.params.id])
    if (!actuelle) return erreur(res, 404, 'Création introuvable.')

    const { champs, message } = await lireCreation(req.body || {})
    if (message) return erreur(res, 400, message)

    // Photos : la liste reçue remplace l'ancienne ; les photos qui n'y
    // sont plus sont effacées du disque.
    let anciennes = null, photos = null
    if (req.body.photos !== undefined) {
        anciennes = await photosDe(actuelle.id)
        photos = lirePhotos(req.body.photos, anciennes)
        if (photos.message) return erreur(res, 400, photos.message)
    }
    // Changement de catégorie : la création passe en fin de la nouvelle.
    if (champs.categorie_id !== actuelle.categorie_id) champs.ordre = await ordreSuivant(champs.categorie_id)

    await db.query('UPDATE creations SET ? WHERE id = ?', [champs, actuelle.id])
    if (photos) {
        await rangerPhotos(actuelle.id, photos.chemins)
        anciennes.filter(ch => !photos.chemins.includes(ch)).forEach(supprimerPhoto)
    }
    res.json({ ok: true })
}))

// Masquer / réafficher sans ouvrir le formulaire.
app.patch('/api/admin/creations/:id/visible', jsonPetit, route(async (req, res) => {
    await db.query('UPDATE creations SET visible = ? WHERE id = ?', [req.body?.visible ? 1 : 0, req.params.id])
    res.json({ ok: true })
}))

app.delete('/api/admin/creations/:id', route(async (req, res) => {
    const [[c]] = await db.query('SELECT id, photo FROM creations WHERE id = ?', [req.params.id])
    if (!c) return erreur(res, 404, 'Création introuvable.')
    const chemins = new Set([...(await photosDe(c.id)), c.photo])
    await db.query('DELETE FROM creations WHERE id = ?', [c.id])   // ses photos_creations partent avec
    chemins.forEach(supprimerPhoto)
    res.json({ ok: true })
}))

// Stock : +1 ou −1 d'un clic (flèches de la liste), borné entre 0 et 999.
app.post('/api/admin/creations/:id/stock', jsonPetit, route(async (req, res) => {
    const delta = req.body?.delta === -1 ? -1 : 1
    const [r] = await db.query('UPDATE creations SET stock = LEAST(999, GREATEST(0, stock + ?)) WHERE id = ?', [delta, req.params.id])
    if (!r.affectedRows) return erreur(res, 404, 'Création introuvable.')
    const [[{ stock }]] = await db.query('SELECT stock FROM creations WHERE id = ?', [req.params.id])
    res.json({ ok: true, stock })
}))

// Nouvel ordre après un glisser-déposer : `ids` est tout le groupe, dans
// l'ordre voulu. `table` vaut 'creations' ou 'categories' (jamais une
// valeur reçue) ; `groupe` restreint les créations à leur catégorie.
async function ordonner(table, ids, groupe, res) {
    const [lignes] = await db.query(`SELECT id FROM ${table} WHERE 1 ${groupe}`)
    const recus = Array.isArray(ids) ? ids.map(n => parseInt(n)) : []
    const trier = (l) => [...l].sort((a, b) => a - b).join()
    // La liste envoyée doit contenir exactement les mêmes éléments.
    if (trier(recus) !== trier(lignes.map(l => l.id))) {
        return erreur(res, 409, 'La liste a changé entre-temps : rechargez la page.')
    }
    for (const [k, id] of recus.entries()) await db.query(`UPDATE ${table} SET ordre = ? WHERE id = ?`, [k, id])
    res.json({ ok: true })
}

app.post('/api/admin/creations/ordre', jsonPetit, route(async (req, res) => {
    const categorie = parseInt(req.body?.categorie_id)
    if (!Number.isInteger(categorie)) return erreur(res, 400, 'Catégorie manquante.')
    await ordonner('creations', req.body?.ids, 'AND categorie_id = ' + db.escape(categorie), res)
}))

// ---------- Catégories ----------

app.post('/api/admin/categories', jsonPetit, route(async (req, res) => {
    const nom = texte(req.body?.nom, 100)
    if (!nom) return erreur(res, 400, 'Le nom est obligatoire.')
    const [[{ max }]] = await db.query('SELECT MAX(ordre) AS max FROM categories')
    await db.query('INSERT INTO categories (slug, nom, intro, ordre) VALUES (?, ?, ?, ?)',
        [await slugLibre(nom), nom, texte(req.body?.intro, 255), (max ?? -1) + 1])
    res.json({ ok: true })
}))

app.put('/api/admin/categories/:id', jsonPetit, route(async (req, res) => {
    const nom = texte(req.body?.nom, 100)
    if (!nom) return erreur(res, 400, 'Le nom est obligatoire.')
    const id = parseInt(req.params.id)
    await db.query('UPDATE categories SET nom = ?, intro = ?, slug = ? WHERE id = ?',
        [nom, texte(req.body?.intro, 255), await slugLibre(nom, id), id])
    res.json({ ok: true })
}))

app.delete('/api/admin/categories/:id', route(async (req, res) => {
    const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM creations WHERE categorie_id = ?', [req.params.id])
    if (n > 0) return erreur(res, 400, `Cette catégorie contient encore ${n} création(s) : déplacez-les ou supprimez-les d'abord.`)
    await db.query('DELETE FROM categories WHERE id = ?', [req.params.id])
    res.json({ ok: true })
}))

app.post('/api/admin/categories/ordre', jsonPetit, route(async (req, res) => {
    await ordonner('categories', req.body?.ids, '', res)
}))

// ---------- Liste d'attente ----------

app.get('/api/admin/liste-attente', route(async (req, res) => {
    const [inscrits] = await db.query(
        "SELECT id, email, DATE_FORMAT(inscrit_le, '%Y-%m-%d %H:%i') AS inscrit_le FROM liste_attente ORDER BY inscrit_le DESC, id DESC")
    res.json({ ok: true, inscrits })
}))

app.delete('/api/admin/liste-attente/:id', route(async (req, res) => {
    await db.query('DELETE FROM liste_attente WHERE id = ?', [req.params.id])
    res.json({ ok: true })
}))

// ---------- Comptes ----------

// Les comptes clientes (sans les mots de passe, évidemment).
app.get('/api/admin/comptes', route(async (req, res) => {
    const [comptes] = await db.query(
        `SELECT c.id, c.email, c.prenom, DATE_FORMAT(c.cree_le, '%Y-%m-%d %H:%i') AS cree_le,
                (SELECT COUNT(*) FROM favoris_comptes f WHERE f.compte_id = c.id) AS favoris
         FROM comptes c ORDER BY c.cree_le DESC, c.id DESC`)
    res.json({ ok: true, comptes: comptes.map(c => ({ ...c, admin: !!ADMIN_EMAIL && c.email === ADMIN_EMAIL })) })
}))

app.delete('/api/admin/comptes/:id', route(async (req, res) => {
    const [[c]] = await db.query('SELECT email FROM comptes WHERE id = ?', [req.params.id])
    if (!c) return erreur(res, 404, 'Compte introuvable.')
    if (ADMIN_EMAIL && c.email === ADMIN_EMAIL) return erreur(res, 400, 'Le compte de l\'atelier ne peut pas être supprimé.')
    await db.query('DELETE FROM comptes WHERE id = ?', [req.params.id])
    res.json({ ok: true })
}))

// ---------- Intérêts (clics « Ça m'intéresse ») ----------

// Le total par création (les plus demandées d'abord) et les 50 derniers clics.
app.get('/api/admin/interets', route(async (req, res) => {
    // Regroupés par création, sous son nom actuel (une création renommée
    // garde tous ses clics). Le nom recopié au moment du clic ne sert que
    // si la création a été supprimée depuis.
    const [parCreation] = await db.query(
        `SELECT MIN(COALESCE(c.nom, i.nom_creation)) AS nom_creation, COUNT(*) AS clics,
                DATE_FORMAT(MAX(i.clique_le), '%Y-%m-%d %H:%i') AS dernier
         FROM interets i LEFT JOIN creations c ON c.id = i.creation_id
         GROUP BY i.creation_id, CASE WHEN i.creation_id IS NULL THEN i.nom_creation END
         ORDER BY clics DESC, MAX(i.clique_le) DESC`)
    const [recents] = await db.query(
        `SELECT i.id, COALESCE(c.nom, i.nom_creation) AS nom_creation, DATE_FORMAT(i.clique_le, '%Y-%m-%d %H:%i') AS clique_le
         FROM interets i LEFT JOIN creations c ON c.id = i.creation_id
         ORDER BY i.clique_le DESC, i.id DESC LIMIT 50`)
    // Les créations les plus mises en favoris (sans compter l'atelier).
    const [favoris] = await db.query(
        `SELECT cr.id, cr.nom, COUNT(*) AS favoris, DATE_FORMAT(MAX(f.ajoute_le), '%Y-%m-%d %H:%i') AS dernier
         FROM favoris_comptes f
         JOIN creations cr ON cr.id = f.creation_id
         JOIN comptes co ON co.id = f.compte_id
         WHERE co.email <> ?
         GROUP BY cr.id, cr.nom ORDER BY favoris DESC, MAX(f.ajoute_le) DESC`, [ADMIN_EMAIL])
    res.json({ ok: true, parCreation, recents, favoris })
}))

app.delete('/api/admin/interets', route(async (req, res) => {
    await db.query('DELETE FROM interets')
    res.json({ ok: true })
}))

// Modifier la page « À propos » (toujours trois blocs, l'icône de chacun
// est fixe). Texte brut, longueurs limitées.
app.put('/api/admin/textes/apropos', express.json({ limit: '16kb' }), route(async (req, res) => {
    const b = req.body || {}
    const valeurs = Array.isArray(b.valeurs) ? b.valeurs : []
    if (valeurs.length !== 3) return erreur(res, 400, 'Il faut exactement trois blocs.')
    const apropos = {
        intro: texte(b.intro, 1500),
        valeurs: valeurs.map(v => ({ titre: texte(v?.titre, 80), texte: texte(v?.texte, 800) }))
    }
    if (!apropos.intro) return erreur(res, 400, 'Le texte d\'introduction est vide.')
    if (apropos.valeurs.some(v => !v.titre || !v.texte)) return erreur(res, 400, 'Chaque bloc doit avoir un titre et un texte.')
    await db.query('INSERT INTO textes (cle, valeur) VALUES (?, ?) ON DUPLICATE KEY UPDATE valeur = VALUES(valeur)',
        ['apropos', JSON.stringify(apropos)])
    res.json({ ok: true, apropos })
}))

// Toute autre adresse /api : une vraie 404 en JSON, pas la page du site.
app.use('/api', (req, res) => erreur(res, 404, 'Adresse inconnue.'))

// Corps de requête illisible ou trop gros : réponse JSON claire, au lieu
// de la page d'erreur HTML d'Express (qui afficherait des détails internes).
app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return erreur(res, 413, 'Envoi trop lourd : ajoutez les photos en plusieurs fois (enregistrez entre deux).')
    if (err.type === 'entity.parse.failed') return erreur(res, 400, 'Requête illisible.')
    console.error(err)
    erreur(res, 500, 'Erreur du serveur, réessayez plus tard.')
})


// ===================================================================
//  Le site
// ===================================================================
// Photos envoyées depuis l'admin : nom aléatoire, donc jamais modifiées
// sur place → elles peuvent rester longtemps en cache.
app.use('/uploads', express.static(DOSSIER_UPLOADS, { maxAge: '30d', index: false }))

// Le site Vue compilé.
app.use(express.static(DOSSIER_SITE, { maxAge: '1d', index: false }))

// Le site est une « application à page unique » : /creations n'existe
// pas comme fichier, c'est le routeur Vue qui affiche le bon écran.
// Toute adresse inconnue reçoit donc index.html.
app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(DOSSIER_SITE, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } }, (err) => {
        if (err) res.status(500).send('Le site n\'est pas compilé : lancez « npm run build ».')
    })
})


// ===================================================================
//  Démarrage
// ===================================================================
initialiserBase()
    .then(() => app.listen(PORT, IP, () => console.log(`Serveur démarré sur http://localhost:${PORT}`)))
    .catch((err) => {
        console.error('Impossible de se connecter à MySQL. Vérifiez les réglages DB_… du fichier .env.')
        console.error(err.message)
        process.exit(1)
    })
