<!-- Formulaire d'ajout ou de modification d'une création.
     La photo est réduite dans le navigateur (utils/image.js) avant l'envoi. -->
<template>
    <form class="carte-admin formulaire" @submit.prevent="enregistrer">
        <h3>{{ creation.id ? 'Modifier « ' + creation.nom + ' »' : 'Nouvelle création' }}</h3>

        <div class="colonnes">
            <div class="photo-zone">
                <div class="apercu">
                    <img v-if="apercu" :src="apercu" alt="Aperçu">
                    <span v-else>🧵<br>Pas de photo</span>
                </div>
                <label class="btn btn-petit btn-ligne choisir">
                    {{ apercu ? 'Changer la photo' : 'Choisir une photo' }}
                    <input type="file" accept="image/*" @change="choisirPhoto" hidden>
                </label>
                <button v-if="apercu" type="button" class="bouton-mini danger" @click="retirerPhoto">Retirer la photo</button>
                <p v-if="traitementPhoto" class="vide">Préparation de la photo…</p>
            </div>

            <div class="champs">
                <div class="champ">
                    <label for="f-nom">Nom *</label>
                    <input id="f-nom" type="text" v-model="f.nom" maxlength="120" required>
                </div>
                <div class="champ">
                    <label for="f-cat">Catégorie</label>
                    <select id="f-cat" v-model="f.categorie_id">
                        <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.nom }}</option>
                    </select>
                </div>
                <div class="champ">
                    <label for="f-prix">Prix</label>
                    <input id="f-prix" type="text" v-model="f.prix" maxlength="30" placeholder="ex. 12 €">
                    <small class="aide">Affiché sur le site. Le montant payé est celui réglé dans le lien PayPal : gardez les deux identiques.</small>
                </div>
                <div class="champ">
                    <label for="f-paypal">Lien de paiement PayPal</label>
                    <input id="f-paypal" type="url" v-model.trim="f.lien_paiement" maxlength="500"
                           placeholder="https://www.paypal.com/ncp/payment/…  ou  https://paypal.me/…">
                    <small class="aide">Laissez vide pour n'afficher que « Ça m'intéresse ».</small>
                </div>
                <div class="champ">
                    <label for="f-stock">Quantité disponible</label>
                    <input id="f-stock" type="number" v-model.number="f.stock" min="0" max="999" step="1" class="court">
                    <small class="aide">Mettez 0 après une vente : la pièce s'affiche « Épuisé » et le bouton PayPal disparaît.</small>
                </div>
                <div class="champ">
                    <label for="f-desc">Courte description</label>
                    <textarea id="f-desc" v-model="f.description" maxlength="2000"></textarea>
                </div>
                <label class="case">
                    <input type="checkbox" v-model="f.visible"> Visible sur le site
                </label>
            </div>
        </div>

        <p v-if="erreur" class="message-erreur">{{ erreur }}</p>
        <div class="boutons">
            <button class="btn" type="submit" :disabled="envoi || traitementPhoto">{{ envoi ? 'Enregistrement…' : 'Enregistrer' }}</button>
            <button class="btn btn-ligne" type="button" @click="$emit('annule')">Annuler</button>
        </div>
    </form>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { api } from '../../utils/api.js'
import { reduireImage } from '../../utils/image.js'

const props = defineProps({
    creation: { type: Object, required: true },
    categories: { type: Array, required: true }
})
const emit = defineEmits(['enregistre', 'annule'])

// Copie de travail : rien n'est modifié tant qu'on n'a pas enregistré.
const f = reactive({
    nom: props.creation.nom,
    description: props.creation.description,
    prix: props.creation.prix,
    categorie_id: props.creation.categorie_id,
    visible: props.creation.visible,
    stock: props.creation.stock ?? 1,
    lien_paiement: props.creation.lien_paiement ?? ''
})
const apercu = ref(props.creation.photo)
const nouvellePhoto = ref(null)     // data URL de la photo choisie, si changée
const photoRetiree = ref(false)
const traitementPhoto = ref(false)
const envoi = ref(false)
const erreur = ref('')

async function choisirPhoto(evenement) {
    const fichier = evenement.target.files[0]
    evenement.target.value = ''
    if (!fichier) return
    erreur.value = ''
    traitementPhoto.value = true
    try {
        nouvellePhoto.value = await reduireImage(fichier)
        apercu.value = nouvellePhoto.value
        photoRetiree.value = false
    } catch (e) {
        erreur.value = e.message
    } finally {
        traitementPhoto.value = false
    }
}

function retirerPhoto() {
    apercu.value = null
    nouvellePhoto.value = null
    photoRetiree.value = true
}

async function enregistrer() {
    envoi.value = true
    erreur.value = ''
    const corps = { ...f, nouvellePhoto: nouvellePhoto.value, retirerPhoto: photoRetiree.value }
    try {
        if (props.creation.id) {
            await api(`/api/admin/creations/${props.creation.id}`, { method: 'PUT', corps })
            emit('enregistre', `« ${f.nom} » a été modifiée.`)
        } else {
            await api('/api/admin/creations', { method: 'POST', corps })
            emit('enregistre', `« ${f.nom} » a été ajoutée.`)
        }
    } catch (e) {
        erreur.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>

<style scoped>
h3 { font-size: 1.4rem; margin-bottom: 1rem; }
.colonnes { display: grid; grid-template-columns: 220px 1fr; gap: 1.5rem; }
.photo-zone { display: flex; flex-direction: column; gap: .5rem; align-items: stretch; }
.apercu {
    aspect-ratio: 4 / 5; border-radius: var(--rayon); overflow: hidden; background: var(--beige);
    display: grid; place-items: center; text-align: center; color: var(--brun-doux);
    border: 2px dashed var(--sable);
}
.apercu img { width: 100%; height: 100%; object-fit: cover; }
.choisir { text-align: center; }
.aide { color: var(--brun-doux); font-size: .8rem; }
.court { max-width: 120px; padding: .6em .8em; border-radius: 10px; border: 1px solid var(--sable); font: 1rem var(--texte); }
.case { display: flex; align-items: center; gap: .5rem; font-weight: 600; cursor: pointer; }
.boutons { display: flex; gap: .6rem; flex-wrap: wrap; margin-top: 1rem; }

@media (max-width: 760px) {
    .colonnes { grid-template-columns: 1fr; }
    .photo-zone { max-width: 260px; margin: 0 auto; width: 100%; }
}
</style>
