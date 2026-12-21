// ===================================================================
//  stores/favoris.js — les créations mises en favori (le petit cœur)
// ===================================================================
//
//  Les favoris sont gardés sur le compte (dans la base) : il faut être
//  connectée. Un clic sur le cœur sans être connectée mène à la page de
//  connexion ; le favori demandé est ajouté juste après.
import { ref, computed, watch } from 'vue'
import { api, compte, aUnCompte } from '../utils/api.js'

export const favoris = ref([])          // identifiants des créations, dans l'ordre d'ajout
export const nombreFavoris = computed(() => favoris.value.length)

const CLE_ATTENTE = 'favori-en-attente'

export const estFavori = (id) => favoris.value.includes(id)

async function charger() {
    try {
        favoris.value = (await api('/api/compte/favoris')).favoris
    } catch {
        favoris.value = []
    }
}

// À chaque connexion / déconnexion : on charge (ou on vide) la liste, et
// on ajoute le favori cliqué avant de se connecter, s'il y en a un.
watch(() => compte.value?.email, async () => {
    if (!aUnCompte.value) { favoris.value = []; return }
    const enAttente = parseInt(sessionStorage.getItem(CLE_ATTENTE))
    sessionStorage.removeItem(CLE_ATTENTE)
    if (Number.isInteger(enAttente)) {
        await api(`/api/compte/favoris/${enAttente}`, { method: 'POST' }).catch(() => {})
    }
    await charger()
}, { immediate: true })

// Renvoie false si la visiteuse doit d'abord se connecter (l'appelant
// l'y envoie) ; le favori est alors mis de côté pour après la connexion.
export async function basculerFavori(id) {
    if (!aUnCompte.value) {
        sessionStorage.setItem(CLE_ATTENTE, String(id))
        return false
    }
    const retirer = estFavori(id)
    // Affichage immédiat, puis enregistrement ; en cas d'échec, on revient.
    const avant = favoris.value
    favoris.value = retirer ? avant.filter(f => f !== id) : [...avant, id]
    try {
        await api(`/api/compte/favoris/${id}`, { method: retirer ? 'DELETE' : 'POST' })
    } catch {
        favoris.value = avant
    }
    return true
}
