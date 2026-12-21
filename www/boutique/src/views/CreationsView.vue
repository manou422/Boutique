<!-- La galerie, lue dans la base. L'adresse décide de ce qui s'affiche :
       /creations            toutes les catégories
       /creations/pochons    seulement les pochons
     Les filtres sont donc de simples liens : on peut partager l'adresse
     d'une catégorie, et le bouton « précédent » du navigateur fonctionne. -->
<template>
    <section class="section">
        <h2 class="titre-section">Les créations</h2>
        <!-- Dès qu'une création a un lien PayPal, on le signale. -->
        <p v-if="paypalDispo" class="sous-titre">Chaque pièce est unique · paiement sécurisé par PayPal</p>
        <p v-else class="sous-titre">Prix indicatifs — chaque pièce est unique.</p>

        <p v-if="etat === 'chargement' && !categories.length" class="info">Chargement des créations…</p>
        <p v-else-if="etat === 'erreur'" class="info">
            Les créations n'ont pas pu être chargées.
            <button class="btn btn-petit" @click="chargerCatalogue({ forcer: true })">Réessayer</button>
        </p>
        <MessageBientot v-else-if="etat === 'ok' && !categories.length" />

        <template v-else>
            <nav class="filtres">
                <RouterLink to="/creations" :class="{ actif: !categorieChoisie }">Tout</RouterLink>
                <RouterLink v-for="cat in categories" :key="cat.id" :to="'/creations/' + cat.slug"
                            :class="{ actif: categorieChoisie === cat.slug }">{{ cat.nom }}</RouterLink>
            </nav>

            <div v-for="cat in categoriesVisibles" :key="cat.id" class="categorie">
                <div class="entete">
                    <h3>{{ cat.nom }}</h3>
                    <p>{{ cat.intro }}</p>
                </div>
                <div class="grille">
                    <CarteCreation v-for="creation in cat.creations" :key="creation.id"
                                   :creation="creation" :categorie="cat" />
                </div>
            </div>
        </template>
    </section>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CarteCreation from '../components/CarteCreation.vue'
import MessageBientot from '../components/MessageBientot.vue'
import { categories, etat, chargerCatalogue } from '../stores/catalogue.js'

chargerCatalogue()

const route = useRoute()
const categorieChoisie = computed(() => route.params.categorie || null)
const paypalDispo = computed(() => categories.value.some(cat => cat.creations.some(c => c.lien_paiement)))

// Catégorie inconnue dans l'adresse : on montre tout plutôt qu'une page vide.
const categoriesVisibles = computed(() => {
    const trouvees = categories.value.filter(cat => cat.slug === categorieChoisie.value)
    return trouvees.length ? trouvees : categories.value
})
</script>

<style scoped>
.info { text-align: center; color: var(--brun-doux); }
.info .btn { margin-left: .5rem; }

.filtres { display: flex; flex-wrap: wrap; justify-content: center; gap: .5rem; margin-bottom: 2.5rem; }
.filtres a {
    background: var(--lin-clair); border: 1px solid var(--sable); color: var(--brun);
    border-radius: 999px; padding: .5em 1.1em; font-weight: 600; font-size: .95rem; text-decoration: none;
}
.filtres a.actif, .filtres a:hover { background: var(--brun); border-color: var(--brun); color: var(--lin); }

.categorie { margin-bottom: 3.5rem; }
.entete { margin-bottom: 1.25rem; border-left: 4px solid var(--terracotta); padding-left: .9rem; }
.entete h3 { font-size: 1.6rem; }
.entete p { margin: .2rem 0 0; color: var(--brun-doux); }

.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1.5rem; }

@media (max-width: 760px) {
    .grille { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1rem; }
}
</style>
