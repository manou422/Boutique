<!-- Formulaire d'ajout ou de modification d'une création.
     Jusqu'à 8 photos, réduites dans le navigateur (utils/image.js) avant l'envoi. -->
<template>
    <form class="carte-admin formulaire" @submit.prevent="enregistrer">
        <h3>{{ creation.id ? 'Modifier « ' + creation.nom + ' »' : 'Nouvelle création' }}</h3>

        <div class="colonnes">
            <div class="photo-zone">
                <div v-if="!photos.length" class="apercu">
                    <span>🧵<br>Pas de photo</span>
                </div>
                <ul v-else class="galerie">
                    <li v-for="(p, i) in photos" :key="p.cle">
                        <img :src="p.apercu" :alt="'Photo ' + (i + 1)">
                        <span v-if="i === 0" class="principale">Principale</span>
                        <div class="commandes">
                            <button type="button" class="bouton-mini" title="Avancer" :disabled="i === 0" @click="deplacerPhoto(i, -1)">◀</button>
                            <button type="button" class="bouton-mini danger" title="Retirer cette photo" @click="photos.splice(i, 1)">✕</button>
                            <button type="button" class="bouton-mini" title="Reculer" :disabled="i === photos.length - 1" @click="deplacerPhoto(i, 1)">▶</button>
                        </div>
                    </li>
                </ul>
                <label v-if="photos.length < MAX_PHOTOS" class="btn btn-petit btn-ligne choisir">
                    {{ photos.length ? 'Ajouter des photos' : 'Choisir des photos' }}
                    <input type="file" accept="image/*" multiple @change="choisirPhotos" hidden>
                </label>
                <small class="aide">{{ photos.length }} / {{ MAX_PHOTOS }} photos. La première est la photo principale ; ◀ ▶ pour changer l'ordre.</small>
                <p v-if="traitementPhoto" class="vide">Préparation des photos…</p>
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
                    <div class="avec-euro">
                        <input id="f-prix" type="text" inputmode="decimal" :value="f.prix" @input="saisirPrix"
                               maxlength="9" placeholder="ex. 12 ou 12,50">
                        <span aria-hidden="true">€</span>
                    </div>
                    <small class="aide">Chiffres seulement (virgule pour les centimes) : le symbole € est ajouté automatiquement. Affiché sur le site. Le montant payé est celui réglé dans le lien PayPal : gardez les deux identiques.</small>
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
    // Le € est affiché à côté du champ et remis par le serveur : on l'enlève ici.
    prix: String(props.creation.prix ?? '').replace(/\s*€$/, ''),
    categorie_id: props.creation.categorie_id,
    visible: props.creation.visible,
    stock: props.creation.stock ?? 1,
    lien_paiement: props.creation.lien_paiement ?? ''
})
// Les photos, dans l'ordre : { chemin } pour une photo déjà enregistrée,
// { nouvelle } (data URL) pour une photo ajoutée ; `apercu` sert à l'afficher.
const MAX_PHOTOS = 8
const dejaLa = props.creation.photos ?? (props.creation.photo ? [props.creation.photo] : [])
let compteur = 0   // clé unique de chaque vignette
const photos = ref(dejaLa.map(chemin => ({ cle: ++compteur, chemin, apercu: chemin })))
const traitementPhoto = ref(false)
const envoi = ref(false)
const erreur = ref('')

async function choisirPhotos(evenement) {
    const fichiers = [...evenement.target.files]
    evenement.target.value = ''
    if (!fichiers.length) return
    erreur.value = ''
    const place = MAX_PHOTOS - photos.value.length
    if (fichiers.length > place) erreur.value = `${MAX_PHOTOS} photos au maximum : seules les ${place} premières sont ajoutées.`
    traitementPhoto.value = true
    try {
        for (const fichier of fichiers.slice(0, place)) {
            const nouvelle = await reduireImage(fichier)
            photos.value.push({ cle: ++compteur, nouvelle, apercu: nouvelle })
        }
    } catch (e) {
        erreur.value = e.message
    } finally {
        traitementPhoto.value = false
    }
}

function deplacerPhoto(i, sens) {
    const [p] = photos.value.splice(i, 1)
    photos.value.splice(i + sens, 0, p)
}

// Prix : on ne garde que les chiffres, et une virgule suivie d'au plus
// deux chiffres (le point devient une virgule). Tout autre caractère
// tapé ou collé disparaît aussitôt.
function saisirPrix(e) {
    const [entier, ...reste] = e.target.value.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',')
    const propre = reste.length ? `${entier},${reste.join('').slice(0, 2)}` : entier
    f.prix = propre
    if (e.target.value !== propre) e.target.value = propre
}

async function enregistrer() {
    envoi.value = true
    erreur.value = ''
    const corps = { ...f, photos: photos.value.map(p => (p.chemin ? { chemin: p.chemin } : { nouvelle: p.nouvelle })) }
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
.colonnes { display: grid; grid-template-columns: 260px 1fr; gap: 1.5rem; }
.photo-zone { display: flex; flex-direction: column; gap: .5rem; align-items: stretch; }
.apercu {
    aspect-ratio: 4 / 5; border-radius: var(--rayon); overflow: hidden; background: var(--beige);
    display: grid; place-items: center; text-align: center; color: var(--brun-doux);
    border: 2px dashed var(--sable);
}
/* Les photos en vignettes, deux par rangée ; la principale prend toute la largeur. */
.galerie { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
.galerie li {
    position: relative; aspect-ratio: 4 / 5; border-radius: 10px; overflow: hidden; background: var(--beige);
}
.galerie li:first-child { grid-column: 1 / -1; }
.galerie img { width: 100%; height: 100%; object-fit: contain; display: block; }   /* photo entière, comme sur le site */
.principale {
    position: absolute; top: 6px; left: 6px; background: var(--brun); color: var(--lin);
    font: 700 .7rem var(--texte); padding: .15em .5em; border-radius: 6px;
}
.commandes {
    position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: center; gap: .25rem;
    padding: .3rem; background: linear-gradient(transparent, rgba(0, 0, 0, .35));
}
.commandes .bouton-mini { padding: .2em .5em; }
.choisir { text-align: center; }
/* Le € posé à droite, à l'intérieur du champ prix. */
.avec-euro { position: relative; }
.avec-euro input { width: 100%; padding-right: 2.2em; }
.avec-euro span {
    position: absolute; right: .9em; top: 50%; transform: translateY(-50%);
    color: var(--brun-doux); font-weight: 700; pointer-events: none;
}
.aide { color: var(--brun-doux); font-size: .8rem; }
.court { max-width: 120px; padding: .6em .8em; border-radius: 10px; border: 1px solid var(--sable); font: 1rem var(--texte); }
.case { display: flex; align-items: center; gap: .5rem; font-weight: 600; cursor: pointer; }
.boutons { display: flex; gap: .6rem; flex-wrap: wrap; margin-top: 1rem; }

@media (max-width: 760px) {
    .colonnes { grid-template-columns: 1fr; }
    .photo-zone { max-width: 260px; margin: 0 auto; width: 100%; }
}
</style>
