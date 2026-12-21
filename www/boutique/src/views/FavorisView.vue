<!-- Les créations mises en favori (cœur), gardées sur le compte. -->
<template>
    <section class="section">
        <h2 class="titre-section">Mes favoris</h2>
        <p class="sous-titre">Vos coups de cœur, gardés sur votre compte.</p>

        <p v-if="etat === 'chargement' && !categories.length" class="info">Chargement…</p>
        <p v-else-if="etat === 'erreur'" class="info">
            Les créations n'ont pas pu être chargées.
            <button class="btn btn-petit" @click="chargerCatalogue({ forcer: true })">Réessayer</button>
        </p>

        <div v-else-if="etat === 'ok' && !liste.length" class="vide">
            <span class="icone" aria-hidden="true">♡</span>
            <h3>Aucun favori pour l'instant</h3>
            <p>Touchez le cœur d'une création pour la retrouver ici.</p>
            <RouterLink to="/creations" class="btn">Voir les créations</RouterLink>
        </div>

        <div v-else class="grille">
            <CarteCreation v-for="{ creation, categorie } in liste" :key="creation.id"
                           :creation="creation" :categorie="categorie" />
        </div>
    </section>
</template>

<script setup>
import { computed } from 'vue'
import CarteCreation from '../components/CarteCreation.vue'
import { categories, etat, chargerCatalogue } from '../stores/catalogue.js'
import { favoris } from '../stores/favoris.js'

chargerCatalogue()

// Dans l'ordre où elles ont été ajoutées en favori.
const liste = computed(() => {
    const parId = new Map()
    for (const categorie of categories.value) {
        for (const creation of categorie.creations) parId.set(creation.id, { creation, categorie })
    }
    return favoris.value.map(id => parId.get(id)).filter(Boolean)
})
</script>

<style scoped>
.info { text-align: center; color: var(--brun-doux); }
.info .btn { margin-left: .5rem; }
.vide {
    max-width: 560px; margin: 0 auto; text-align: center;
    background: var(--lin-clair); border: 2px dashed var(--sable); border-radius: 24px; padding: 2.5rem 1.5rem;
}
.vide .icone { font-size: 2.6rem; color: var(--terracotta); display: block; line-height: 1; margin-bottom: .5rem; }
.vide h3 { font-size: 1.4rem; }
.vide p { color: var(--brun-doux); margin: .6rem 0 1.4rem; }
.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1.5rem; }

@media (max-width: 760px) {
    .grille { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1rem; }
}
</style>
