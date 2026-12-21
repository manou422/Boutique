<!-- Les photos d'une création, les unes à côté des autres : on passe de
     l'une à l'autre en faisant glisser le doigt (défilement natif, aimanté
     photo par photo), ou avec les flèches ‹ › sur ordinateur. Les points
     en bas indiquent où l'on en est. -->
<template>
    <div class="carrousel">
        <div ref="piste" class="piste" @scroll.passive="surDefilement">
            <PhotoCadre v-for="(src, i) in photos" :key="src" class="diapo" :src="src"
                        :ratio="i === 0 ? null : ratio" @ratio="r => { if (i === 0) ratio = r }"
                        :alt="alt + (photos.length > 1 ? ` (photo ${i + 1} sur ${photos.length})` : '')" />
        </div>
        <template v-if="photos.length > 1">
            <button v-if="index > 0" type="button" class="fleche gauche" aria-label="Photo précédente" @click="aller(index - 1)">‹</button>
            <button v-if="index < photos.length - 1" type="button" class="fleche droite" aria-label="Photo suivante" @click="aller(index + 1)">›</button>
            <div class="points" aria-hidden="true">
                <span v-for="(src, i) in photos" :key="src" :class="{ actif: i === index }"></span>
            </div>
        </template>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import PhotoCadre from './PhotoCadre.vue'

defineProps({
    photos: { type: Array, required: true },
    alt: { type: String, default: '' }
})

const piste = ref(null)
const index = ref(0)
// Forme de la photo principale : les suivantes prennent la même, pour que
// la carte ne change pas de hauteur d'une photo à l'autre.
const ratio = ref(null)

function surDefilement() {
    const p = piste.value
    index.value = Math.round(p.scrollLeft / p.clientWidth)
}

function aller(i) {
    const p = piste.value
    p.scrollTo({ left: i * p.clientWidth, behavior: 'smooth' })
}
</script>

<style scoped>
.carrousel { position: relative; }
.piste {
    display: flex; overflow-x: auto; scroll-snap-type: x mandatory;
    scrollbar-width: none; overscroll-behavior-x: contain;
}
.piste::-webkit-scrollbar { display: none; }
.piste { align-items: flex-start; }
.diapo { flex: 0 0 100%; scroll-snap-align: start; }
.fleche {
    position: absolute; top: 50%; transform: translateY(-50%);
    width: 34px; height: 34px; border-radius: 50%; border: 0; cursor: pointer;
    background: rgba(255, 255, 255, .85); color: var(--brun); font-size: 1.4rem; line-height: 1;
    display: grid; place-items: center; box-shadow: var(--ombre);
    opacity: 0; transition: opacity .2s;
}
.gauche { left: 8px; }
.droite { right: 8px; }
.carrousel:hover .fleche, .fleche:focus-visible { opacity: 1; }
/* Écrans tactiles : pas de survol, les flèches restent visibles. */
@media (hover: none) { .fleche { opacity: .9; } }
.points {
    position: absolute; bottom: 8px; left: 0; right: 0;
    display: flex; justify-content: center; gap: 5px; pointer-events: none;
}
.points span { width: 7px; height: 7px; border-radius: 50%; background: rgba(255, 255, 255, .6); box-shadow: 0 0 2px rgba(0, 0, 0, .3); }
.points span.actif { background: #fff; }
</style>
