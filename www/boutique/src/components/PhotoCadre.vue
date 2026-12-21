<!-- Un cadre photo de galerie. Le cadre prend la forme de la photo (carrée,
     en hauteur, en largeur), dans des limites raisonnables ; la photo y
     est toujours entière. `ratio` impose une forme (utilisé par le
     carrousel : toutes ses photos prennent la forme de la principale).
     S'il n'y a pas encore de photo (ou si elle ne se charge pas), il
     affiche un emplacement « Photo à venir ». -->
<template>
    <div class="photo" :style="{ aspectRatio: ratio ?? naturel ?? RATIO_ATTENTE }">
        <img v-if="src && !manquante" :src="src" :alt="alt" loading="lazy" @load="charge" @error="manquante = true">
        <div v-else class="photo-vide">
            <span class="photo-icone">🧵</span>
            <span>Photo à venir</span>
        </div>
    </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
    src: { type: String, default: null },
    alt: { type: String, default: '' },
    ratio: { type: Number, default: null }
})
const emit = defineEmits(['ratio'])

// Forme du cadre avant que la photo soit chargée (et sans photo).
const RATIO_ATTENTE = 4 / 5
// Bornes : de « bien plus haute que large » à « bien plus large que haute ».
const RATIO_MIN = 3 / 5
const RATIO_MAX = 16 / 9

const manquante = ref(false)
const naturel = ref(null)

function charge(e) {
    const { naturalWidth: l, naturalHeight: h } = e.target
    if (!l || !h) return
    naturel.value = Math.min(RATIO_MAX, Math.max(RATIO_MIN, l / h))
    emit('ratio', naturel.value)
}

// Si le cadre est réutilisé pour une autre photo, on retente l'affichage.
watch(() => props.src, () => { manquante.value = false; naturel.value = null })
</script>

<style scoped>
.photo { position: relative; overflow: hidden; background: var(--beige); }
/* `contain` : la photo entière est visible, jamais rognée. Le cadre ayant
   la forme de la photo, il n'y a de fond beige visible que pour les
   formes extrêmes (bornées) ou les photos secondaires d'un carrousel. */
.photo img { width: 100%; height: 100%; object-fit: contain; display: block; }
.photo-vide {
    position: absolute; inset: 10px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3rem;
    border: 2px dashed var(--sable); border-radius: calc(var(--rayon) - 4px);
    color: var(--brun-doux); font-size: .9rem;
}
.photo-icone { font-size: 1.8rem; opacity: .6; }
</style>
