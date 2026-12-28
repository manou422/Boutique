<!-- Une vignette de la galerie : photo(s) qui défilent, nom, prix, description, et deux boutons :
       « Payer avec PayPal » → ouvre le lien PayPal de la création (s'il y en a un) ;
       « Ça m'intéresse »    → clic compté (onglet Intérêts) + « Merci, c'est noté ! » ;
       ♡                     → ajoute / retire des favoris.
     Une pièce épuisée porte un bandeau « Épuisé » et n'a plus de bouton PayPal. -->
<template>
    <article class="carte" :class="{ vendue: creation.vendu }">
        <!-- Pas encore de photo : pas de cadre, la vignette ne montre que le texte. -->
        <div v-if="creation.photo" class="photo-zone">
            <CarrouselPhotos :photos="creation.photos?.length ? creation.photos : [creation.photo]" :alt="creation.nom" />
            <span v-if="creation.vendu" class="bandeau">Épuisé</span>
        </div>
        <div class="corps">
            <div class="ligne">
                <h4>{{ creation.nom }}
                    <span v-if="creation.vendu && !creation.photo" class="vendu-texte">Épuisé</span>
                </h4>
                <span class="prix">{{ creation.prix }}</span>
            </div>
            <p>{{ creation.description }}</p>
            <div class="boutons">
                <a v-if="paypal" class="btn btn-petit" :href="paypal"
                   target="_blank" rel="noopener noreferrer">Payer avec PayPal</a>
                <button type="button" class="btn btn-petit" :class="{ 'btn-ligne': paypal || interesse }"
                        :disabled="interesse" @click="signalerInteret">
                    {{ interesse ? 'Merci, c\'est noté !' : 'Ça m\'intéresse' }}
                </button>
                <button type="button" class="coeur" :class="{ actif: favori }" @click="cliquerCoeur"
                        :aria-pressed="favori" :aria-label="favori ? 'Retirer des favoris' : 'Ajouter aux favoris'"
                        :title="favori ? 'Retirer des favoris' : 'Ajouter aux favoris'">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.6 5c2.1 0 3.6 1.2 5.4 3.2C13.8 6.2 15.3 5 17.4 5 21 5 23 8.6 21.6 11.8 19.5 16.4 12 21 12 21z"/></svg>
                </button>
            </div>
        </div>
    </article>
</template>

<script setup>
import { computed, ref, onMounted, watch } from 'vue'
import CarrouselPhotos from './CarrouselPhotos.vue'
import { useRoute, useRouter } from 'vue-router'
import { estFavori, basculerFavori } from '../stores/favoris.js'
import { jeton, estAdmin } from '../utils/api.js'

const props = defineProps({
    creation: { type: Object, required: true },
    categorie: { type: Object, required: true }
})

const favori = computed(() => estFavori(props.creation.id))

// Sans être connectée : direction la connexion ; le cœur cliqué sera
// ajouté aux favoris juste après, et on reviendra sur cette page.
const route = useRoute()
const router = useRouter()
async function cliquerCoeur() {
    if (!(await basculerFavori(props.creation.id))) {
        router.push({ path: '/connexion', query: { retour: route.fullPath, raison: 'favoris' } })
    }
}

// Le serveur ne donne le lien que pour une pièce disponible ; on revérifie
// quand même ici qu'il mène bien à PayPal, en https.
const paypal = computed(() => {
    const lien = props.creation.lien_paiement
    if (!lien || props.creation.vendu) return null
    try {
        const url = new URL(lien)
        const hote = url.hostname.toLowerCase()
        const ok = url.protocol === 'https:' &&
            ['paypal.com', 'paypal.me'].some(d => hote === d || hote.endsWith('.' + d))
        return ok ? url.href : null
    } catch {
        return null
    }
})

// Prévient le serveur du clic (compté dans l'onglet Intérêts de l'admin)
// et remercie aussitôt, sans attendre la réponse. `keepalive` garantit
// que l'envoi aboutit même si la page est quittée entre-temps.
// Le clic est retenu dans le navigateur : le bouton reste grisé, même
// si la page est rechargée (le serveur, lui, ne compte qu'un clic par
// adresse IP et par création).
// Pour l'atelier connecté, le clic n'est retenu que le temps de la
// session (sessionStorage, vidé à la déconnexion et à la fermeture du
// navigateur) : le bouton redevient cliquable ensuite.
const cleInteret = () => 'interet-' + props.creation.id
const stockage = () => (estAdmin.value ? sessionStorage : localStorage)
function dejaClique() {
    try { return !!stockage().getItem(cleInteret()) } catch { return false }
}
const interesse = ref(false)
onMounted(() => {
    // La session est vérifiée après l'affichage : on relit quand on sait
    // si c'est l'atelier. Ses anciens clics, gardés durablement avant ce
    // réglage, sont oubliés.
    watch(estAdmin, (admin) => {
        if (admin) try { localStorage.removeItem(cleInteret()) } catch { /* navigation privée */ }
        interesse.value = dejaClique()
    }, { immediate: true })
})

function signalerInteret() {
    if (interesse.value) return
    interesse.value = true
    try { stockage().setItem(cleInteret(), String(Date.now())) } catch { /* navigation privée */ }
    fetch('/api/interet', {
        method: 'POST',
        // Avec le jeton : le serveur reconnaît l'atelier et ne compte pas ses clics.
        headers: { 'Content-Type': 'application/json', ...(jeton.value ? { Authorization: `Bearer ${jeton.value}` } : {}) },
        body: JSON.stringify({ creation_id: props.creation.id }),
        keepalive: true
    }).catch(() => { /* sans importance pour la visiteuse */ })
}
</script>

<style scoped>
.carte {
    background: var(--lin-clair); border-radius: var(--rayon); overflow: hidden;
    box-shadow: var(--ombre); display: flex; flex-direction: column;
    transition: transform .25s;
}
.carte:hover { transform: translateY(-4px); }
.photo-zone { position: relative; }
.vendue .photo-zone :deep(.photo) { filter: grayscale(.5); opacity: .7; }
.bandeau {
    position: absolute; top: 14px; left: -6px;
    background: var(--brun); color: var(--lin); font-weight: 700; letter-spacing: .08em;
    text-transform: uppercase; font-size: .8rem; padding: .3em 1em; border-radius: 0 6px 6px 0;
    box-shadow: var(--ombre);
}
.vendu-texte {
    display: inline-block; vertical-align: middle; margin-left: .3rem;
    background: var(--brun); color: var(--lin); font: 700 .7rem var(--texte); letter-spacing: .08em;
    text-transform: uppercase; padding: .2em .7em; border-radius: 6px;
}
.corps { padding: 1rem 1.1rem 1.25rem; display: flex; flex-direction: column; flex: 1; }
.ligne { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; }
h4 { font-size: 1.15rem; }
.prix { font-weight: 700; color: var(--terracotta-fonce); white-space: nowrap; }
p { margin: .4rem 0 1rem; color: var(--brun-doux); font-size: .95rem; flex: 1; }
.boutons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
/* Après le clic : « Merci, c'est noté ! », grisé et inactif
   (aucune réaction au survol). */
.boutons .btn:disabled, .boutons .btn:disabled:hover {
    opacity: 1; cursor: not-allowed; transform: none; box-shadow: none;
    background: #ebe7e5; color: #8f8784; border-color: #d3cdca;
}
/* Le cœur des favoris, poussé à droite de la rangée de boutons. */
.coeur {
    margin-left: auto; flex: 0 0 auto; width: 40px; height: 40px; border-radius: 50%;
    display: grid; place-items: center; cursor: pointer;
    background: transparent; border: 2px solid var(--sable); transition: border-color .2s, transform .15s;
}
.coeur svg { width: 20px; height: 20px; fill: none; stroke: var(--terracotta); stroke-width: 2; stroke-linejoin: round; }
.coeur:hover { border-color: var(--terracotta); }
.coeur:active { transform: scale(.9); }
.coeur.actif { border-color: var(--terracotta); background: var(--lin); }
.coeur.actif svg { fill: var(--terracotta); }

@media (max-width: 760px) {
    .ligne { flex-direction: column; gap: 0; }
}
</style>
