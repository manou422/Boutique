<!-- Un cadre photo de galerie. S'il n'y a pas encore de photo (ou si
     elle ne se charge pas), il affiche un emplacement « Photo à venir ». -->
<template>
    <div class="photo">
        <img v-if="src && !manquante" :src="src" :alt="alt" loading="lazy" @error="manquante = true">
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
    alt: { type: String, default: '' }
})

const manquante = ref(false)
// Si le cadre est réutilisé pour une autre photo, on retente l'affichage.
watch(() => props.src, () => { manquante.value = false })
</script>

<style scoped>
.photo { position: relative; overflow: hidden; background: var(--beige); aspect-ratio: 4 / 5; }
/* `contain` : la photo entière est visible, jamais rognée ; s'il reste de
   la place (photo plus large ou plus haute que le cadre), le fond beige
   la complète. Le cadre garde sa taille : les cartes restent alignées. */
.photo img { width: 100%; height: 100%; object-fit: contain; display: block; }
.photo-vide {
    position: absolute; inset: 10px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3rem;
    border: 2px dashed var(--sable); border-radius: calc(var(--rayon) - 4px);
    color: var(--brun-doux); font-size: .9rem;
}
.photo-icone { font-size: 1.8rem; opacity: .6; }
</style>
