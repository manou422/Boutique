// Les liens de contact, calculés à partir de config.js.
import config from '../config.js'

export const urlInstagram = `https://www.instagram.com/${config.instagram.replace(/^@/, '')}/`

// E-mail de secours pour la liste d'attente, si le serveur est injoignable.
export function mailListeAttente(email) {
    const sujet = `Liste d'attente ${config.atelier}`
    const corps = `Bonjour,\n\nJe souhaite être prévenu·e du lancement : ${email}`
    return `mailto:${config.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`
}
