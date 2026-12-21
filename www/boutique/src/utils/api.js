// ===================================================================
//  api.js — tous les échanges avec le serveur passent par ici
// ===================================================================
//
//  api('/api/catalogue')                         → GET
//  api('/api/admin/creations', { method: 'POST', corps: {...} })
//
//  - le corps est envoyé en JSON ;
//  - le jeton de connexion, s'il existe, est joint dans l'en-tête
//    Authorization ;
//  - une réponse en erreur devient une exception avec le message du
//    serveur, à afficher telle quelle ;
//  - une session expirée (401) déconnecte.
//
//  La session : « jeton » (gardé dans le navigateur) et « compte »
//  ({ email, prenom, admin }, ou null si personne n'est connecté).
import { ref, computed } from 'vue'

const CLE = 'jeton'
localStorage.removeItem('jeton-admin')     // ancien format, plus valable

export const jeton = ref(localStorage.getItem(CLE) || '')
export const compte = ref(null)
export const estConnectee = computed(() => !!compte.value)
export const estAdmin = computed(() => !!compte.value?.admin)
// Un vrai compte (pas la connexion admin par simple mot de passe).
export const aUnCompte = computed(() => !!compte.value?.email)

export function ouvrirSession(nouveauJeton, nouveauCompte) {
    jeton.value = nouveauJeton
    compte.value = nouveauCompte
    localStorage.setItem(CLE, nouveauJeton)
}

export function fermerSession() {
    jeton.value = ''
    compte.value = null
    localStorage.removeItem(CLE)
}

// Au démarrage : le jeton gardé est-il encore bon ? Le résultat est
// attendu par le routeur avant d'ouvrir une page réservée.
export const sessionPrete = (async () => {
    if (!jeton.value) return
    try {
        const d = await api('/api/compte')
        compte.value = d.compte
    } catch {
        // Hors ligne : on garde le jeton et on réessaiera ; 401 : déjà fermé.
    }
})()

export async function api(chemin, { method = 'GET', corps } = {}) {
    const entetes = {}
    if (corps !== undefined) entetes['Content-Type'] = 'application/json'
    if (jeton.value) entetes.Authorization = `Bearer ${jeton.value}`

    let reponse
    try {
        reponse = await fetch(chemin, {
            method,
            headers: entetes,
            body: corps === undefined ? undefined : JSON.stringify(corps)
        })
    } catch {
        throw new Error('Le serveur ne répond pas. Vérifiez votre connexion.')
    }

    // Une réponse qui n'est pas du JSON (une page HTML, par exemple parce
    // qu'un autre programme occupe le port du serveur) est une erreur :
    // sans ce contrôle, la page resterait bloquée sur « Chargement… ».
    const donnees = await reponse.json().catch(() => null)
    if (donnees === null) {
        throw new Error('Le serveur a renvoyé une réponse inattendue. Est-il bien démarré ?')
    }

    // Session expirée ou coupée (mot de passe changé ailleurs…) : on se
    // déconnecte ; une page réservée renvoie alors vers la connexion.
    if (reponse.status === 401 && jeton.value && !chemin.endsWith('/connexion')) {
        fermerSession()
        if (location.pathname.startsWith('/admin') || location.pathname === '/mon-compte' || location.pathname === '/favoris') {
            window.location.assign('/connexion?retour=' + encodeURIComponent(location.pathname))
        }
    }
    if (!reponse.ok || donnees.ok === false) {
        throw new Error(donnees.message || 'Une erreur est survenue, réessayez plus tard.')
    }
    return donnees
}
