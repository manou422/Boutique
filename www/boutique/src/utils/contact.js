// Les liens de contact, calculés à partir de config.js.
import config from '../config.js'

export const urlInstagram = `https://www.instagram.com/${config.instagram.replace(/^@/, '')}/`

// Lien « mailto: » qui ouvre un e-mail prérempli avec le nom de l'article.
export function mailInteret(creation, categorie) {
    const sujet = `Ça m'intéresse : ${creation.nom}`
    const corps =
        `Bonjour,\n\nJe suis intéressé·e par l'article « ${creation.nom} » ` +
        `(${categorie.nom}, prix indicatif ${creation.prix}).\n\n` +
        `Pourriez-vous me donner plus d'informations ?\n\nMerci !`
    return `mailto:${config.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`
}

// E-mail de secours pour la liste d'attente, si le serveur est injoignable.
export function mailListeAttente(email) {
    const sujet = `Liste d'attente ${config.atelier}`
    const corps = `Bonjour,\n\nJe souhaite être prévenu·e du lancement : ${email}`
    return `mailto:${config.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`
}
