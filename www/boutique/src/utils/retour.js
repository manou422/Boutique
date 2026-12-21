// Où aller après une connexion ? L'adresse ?retour=… si c'est bien une
// page du site (jamais un autre site : « //exemple.com » est refusé),
// sinon l'espace admin pour l'atelier, l'accueil pour les autres.
export function adresseRetour(route, compte) {
    const retour = String(route.query.retour || '')
    if (retour.startsWith('/') && !retour.startsWith('//') && !retour.startsWith('/\\')) return retour
    return compte?.admin ? '/admin' : '/'
}
