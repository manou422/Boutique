// ===================================================================
//  stores/catalogue.js — les créations affichées sur le site public
// ===================================================================
//
//  Chargées une seule fois depuis le serveur (/api/catalogue), puis
//  partagées par l'accueil et la galerie.
import { ref } from 'vue'
import { api } from '../utils/api.js'

export const categories = ref([])
export const etat = ref('')          // '', 'chargement', 'ok' ou 'erreur'

let enCours = null

export function chargerCatalogue({ forcer = false } = {}) {
    if (enCours && !forcer) return enCours
    etat.value = 'chargement'
    enCours = api('/api/catalogue')
        .then((d) => {
            if (!Array.isArray(d.categories)) throw new Error('Réponse inattendue')
            categories.value = d.categories
            etat.value = 'ok'
        })
        .catch(() => { etat.value = 'erreur'; enCours = null })
    return enCours
}
