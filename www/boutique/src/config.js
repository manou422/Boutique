// ===================================================================
//  config.js — les réglages fixes du site
// ===================================================================
//
//  Nom, slogan, e-mail, Instagram, logo. Après une modification :
//  `npm run build` dans le dossier www, puis renvoyer boutique/dist en ligne.
//
//  Les créations, catégories et photos ne sont plus ici : elles sont dans
//  la base de données et se gèrent depuis l'espace admin (/admin).

export default {
    // Nom de l'atelier (en-tête, onglet du navigateur, pied de page)
    atelier: 'ManuCreaCouture',

    // Petite phrase sous le nom (celle du logo)
    slogan: 'Fait main avec passion',

    // Logo rond (boutique/public/logo.jpg) : en-tête, accueil, pied de page
    logo: '/logo.jpg',

    // Adresse qui reçoit les e-mails « Ça m'intéresse »
    email: 'manou422@icloud.com',

    // Compte Instagram, sans le @
    instagram: 'manucreacouture'
}
