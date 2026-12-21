<!-- Onglet « Créations » : la liste par catégorie, avec pour chacune
     une poignée ☰ pour la glisser à une autre place, ↑ / ↓ pour le stock,
     masquer / modifier / supprimer, et le formulaire d'ajout ou de
     modification. -->
<template>
    <div>
        <FormulaireCreation v-if="enEdition" :creation="enEdition" :categories="categories"
                            @enregistre="apresEnregistrement" @annule="enEdition = null" />

        <template v-else>
            <div class="haut">
                <button class="btn" @click="nouvelle" :disabled="!categories.length">+ Ajouter une création</button>
                <p v-if="!categories.length && !chargement" class="vide">Créez d'abord une catégorie (onglet Catégories).</p>
            </div>
            <p v-if="message" class="message-ok">{{ message }}</p>
            <p v-if="erreur" class="message-erreur">{{ erreur }}</p>
            <p v-if="chargement" class="vide">Chargement…</p>

            <div v-for="cat in categories" :key="cat.id" class="carte-admin">
                <h3>{{ cat.nom }} <span class="compte">({{ cat.creations.length }})</span></h3>
                <p v-if="!cat.creations.length" class="vide">Aucune création dans cette catégorie.</p>
                <ul class="liste">
                    <li v-for="c in cat.creations" :key="c.id" :class="{ masquee: !c.visible, glissee: glisser.enCours.value === c }">
                        <button class="poignee" title="Glisser pour changer l'ordre"
                                aria-label="Changer l'ordre (glisser, ou flèches du clavier)"
                                @pointerdown="glisser.commencer($event, cat.creations, c)"
                                @keydown="glisser.clavier($event, cat.creations, c)">☰</button>
                        <div class="vignette">
                            <img v-if="c.photo" :src="c.photo" alt="">
                            <span v-else>🧵</span>
                        </div>
                        <div class="infos">
                            <strong>{{ c.nom }}</strong>
                            <span class="prix">{{ c.prix }}</span>
                            <span v-if="c.stock <= 0" class="etiquette vendue">épuisé</span>
                            <span v-else class="stock">{{ c.stock }} dispo</span>
                            <span v-if="!c.visible" class="etiquette">masquée</span>
                            <span v-if="c.photos?.length > 1" class="stock">· {{ c.photos.length }} photos</span>
                            <span v-if="c.lien_paiement" class="stock">· PayPal ✓</span>
                            <span v-if="c.favoris" class="stock" :title="c.favoris + ' personne(s) l’ont en favori'">· ♥ {{ c.favoris }}</span>
                        </div>
                        <div class="actions">
                            <button class="bouton-mini" title="Stock +1" :disabled="c.stock >= 999" @click="changerStock(c, 1)">↑</button>
                            <button class="bouton-mini" title="Stock −1" :disabled="c.stock <= 0" @click="changerStock(c, -1)">↓</button>
                            <button class="bouton-mini" @click="basculerVisible(c)">{{ c.visible ? 'Masquer' : 'Afficher' }}</button>
                            <button class="bouton-mini" @click="modifier(c)">Modifier</button>
                            <button class="bouton-mini danger" @click="supprimer(c)">Supprimer</button>
                        </div>
                    </li>
                </ul>
            </div>
        </template>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api.js'
import { chargerCatalogue } from '../../stores/catalogue.js'
import { useGlisser } from '../../utils/glisser.js'
import FormulaireCreation from './FormulaireCreation.vue'

const categories = ref([])
const chargement = ref(true)
const erreur = ref('')
const message = ref('')
const enEdition = ref(null)   // la création ouverte dans le formulaire (null = liste)

async function charger() {
    try {
        categories.value = (await api('/api/admin/catalogue')).categories
        erreur.value = ''
    } catch (e) {
        erreur.value = e.message
    } finally {
        chargement.value = false
    }
}
charger()

// Après chaque changement : on recharge la liste, et le site public
// sera à jour à la prochaine visite de la galerie.
async function action(promesse, texteOk = '') {
    erreur.value = ''
    message.value = ''
    try {
        await promesse
        message.value = texteOk
        await charger()
        chargerCatalogue({ forcer: true })
    } catch (e) {
        erreur.value = e.message
    }
}

function nouvelle() {
    enEdition.value = { nom: '', description: '', prix: '', photo: null, visible: true, stock: 1, lien_paiement: '', categorie_id: categories.value[0]?.id }
}
function modifier(c) {
    enEdition.value = { ...c }
}
function apresEnregistrement(texte) {
    enEdition.value = null
    action(Promise.resolve(), texte)
    window.scrollTo({ top: 0 })
}

// Ordre : la poignée ☰ fait glisser la ligne ; on enregistre au lâcher.
const glisser = useGlisser((liste) => action(api('/api/admin/creations/ordre', {
    method: 'POST', corps: { categorie_id: liste[0].categorie_id, ids: liste.map(c => c.id) }
})))

// Stock : les flèches ajoutent ou retirent une pièce.
const changerStock = (c, delta) => action(api(`/api/admin/creations/${c.id}/stock`, { method: 'POST', corps: { delta } }))

const basculerVisible = (c) => action(
    api(`/api/admin/creations/${c.id}/visible`, { method: 'PATCH', corps: { visible: !c.visible } }),
    c.visible ? `« ${c.nom} » est masquée du site.` : `« ${c.nom} » est de nouveau visible.`)

function supprimer(c) {
    if (!confirm(`Supprimer définitivement « ${c.nom} » et sa photo ?`)) return
    action(api(`/api/admin/creations/${c.id}`, { method: 'DELETE' }), `« ${c.nom} » a été supprimée.`)
}
</script>

<style scoped>
.haut { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
h3 { font-size: 1.3rem; margin-bottom: .75rem; }
.compte { color: var(--brun-doux); font-size: 1rem; font-weight: 400; }
.liste { list-style: none; margin: 0; padding: 0; }
.liste li {
    display: flex; align-items: center; gap: .9rem; padding: .6rem 0;
    border-top: 1px solid var(--beige);
}
.liste li.masquee { opacity: .55; }
.liste li.glissee { background: var(--beige); border-radius: 8px; box-shadow: 0 4px 14px rgba(0, 0, 0, .12); }
.vignette {
    flex: 0 0 52px; height: 52px; border-radius: 8px; overflow: hidden;
    background: var(--beige); display: grid; place-items: center;
}
.vignette img { width: 100%; height: 100%; object-fit: cover; }
.infos { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: .2rem .6rem; }
.prix { color: var(--terracotta-fonce); font-weight: 700; font-size: .9rem; }
.etiquette { background: var(--brun-doux); color: #fff; border-radius: 6px; padding: 0 .45em; font-size: .75rem; }
.etiquette.vendue { background: var(--terracotta-fonce); }
.stock { color: var(--brun-doux); font-size: .8rem; }
.actions { display: flex; gap: .3rem; flex-wrap: wrap; justify-content: flex-end; }

@media (max-width: 760px) {
    .liste li { flex-wrap: wrap; }
    .actions { width: 100%; justify-content: flex-start; }
}
</style>
