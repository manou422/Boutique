// ===================================================================
//  creer-admin.js — crée (ou remet à zéro) le compte de l'atelier
// ===================================================================
//
//  À lancer depuis le dossier www, sur l'ordinateur ou en SSH :
//      node --env-file=.env creer-admin.js "votre-mot-de-passe"
//
//  L'adresse est celle de ADMIN_EMAIL (ou, à défaut, NOTIFICATION_EMAIL)
//  dans le .env. Le serveur doit avoir démarré au moins une fois (pour
//  que la table « comptes » existe). Les connexions déjà ouvertes avec
//  l'ancien mot de passe sont coupées.
const crypto = require('crypto')
const mysql = require('mysql2/promise')

;(async () => {
    const email = (process.env.ADMIN_EMAIL || process.env.NOTIFICATION_EMAIL || '').trim().toLowerCase()
    const motDePasse = process.argv[2] || ''
    if (!email) throw new Error('ADMIN_EMAIL (ou NOTIFICATION_EMAIL) manque dans le .env.')
    if (motDePasse.length < 8) throw new Error('Donnez un mot de passe d\'au moins 8 caractères.')

    // Même format que server.js : « scrypt$sel$empreinte ».
    const sel = crypto.randomBytes(16)
    const h = crypto.scryptSync(motDePasse, sel, 64)
    const empreinte = `scrypt$${sel.toString('hex')}$${h.toString('hex')}`

    const host = process.env.DB_HOST || 'localhost'
    const db = await mysql.createConnection({
        host,
        port: parseInt(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'boutique_couture',
        allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(host)
    })
    try {
        await db.query(
            `INSERT INTO comptes (email, mot_de_passe) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE mot_de_passe = VALUES(mot_de_passe), version_session = version_session + 1`,
            [email, empreinte])
        console.log(`✔ Compte atelier prêt : ${email}. Connectez-vous sur le site avec ce mot de passe.`)
    } finally {
        await db.end()
    }
})().catch((e) => {
    console.error('✘ ' + e.message)
    process.exit(1)
})
