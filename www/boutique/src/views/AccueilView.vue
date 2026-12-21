<!-- L'accueil : logo et nom de l'atelier, puis un accès à chaque
     catégorie de créations (lues dans la base). -->
<template>
    <section class="hero">
        <img :src="config.logo" :alt="'Logo ' + config.atelier" class="logo-rond logo-hero" width="190" height="190">
        <p class="surtitre">Atelier couture · fait main avec passion</p>
        <h1>{{ config.atelier }}</h1>
        <div class="actions">
            <RouterLink to="/creations" class="btn">Voir les créations</RouterLink>
            <RouterLink to="/liste-attente" class="btn btn-ligne">Être prévenu·e du lancement</RouterLink>
        </div>
    </section>

    <section v-if="categories.length" class="section">
        <h2 class="titre-section">Les familles de créations</h2>
        <p class="sous-titre">Choisissez une catégorie pour découvrir les pièces.</p>
        <div class="familles">
            <RouterLink v-for="cat in categories" :key="cat.id" :to="'/creations/' + cat.slug" class="famille">
                <h3>{{ cat.nom }}</h3>
                <p>{{ cat.intro }}</p>
                <span class="nombre">{{ cat.creations.length }} création{{ cat.creations.length > 1 ? 's' : '' }} →</span>
            </RouterLink>
        </div>
    </section>

    <!-- Aucune création en ligne pour l'instant. -->
    <section v-else-if="etat === 'ok'" class="section">
        <MessageBientot />
    </section>
</template>

<script setup>
import config from '../config.js'
import MessageBientot from '../components/MessageBientot.vue'
import { categories, etat, chargerCatalogue } from '../stores/catalogue.js'

chargerCatalogue()
</script>

<style scoped>
.hero {
    max-width: 800px; margin: 0 auto;
    padding: 4rem 1.25rem 2rem;
    text-align: center;
}
.logo-hero { width: 190px; height: 190px; margin: 0 auto 1.5rem; box-shadow: var(--ombre); }
.surtitre { text-transform: uppercase; letter-spacing: .15em; font-size: .8rem; color: var(--terracotta); font-weight: 700; margin: 0 0 .5rem; }
/* Le nom tient toujours sur une seule ligne : la taille s'adapte à l'écran. */
h1 { font-size: clamp(1.8rem, 7.5vw, 3.4rem); white-space: nowrap; }
@media (min-width: 761px) {
    h1 { font-size: clamp(2.6rem, 6vw, 4rem); }
}
.actions { display: flex; flex-wrap: wrap; gap: .8rem; justify-content: center; margin-top: 2.5rem; }

.familles { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.5rem; }
.famille {
    background: var(--lin-clair); border-radius: var(--rayon); overflow: hidden;
    box-shadow: var(--ombre); text-decoration: none; color: inherit;
    padding: 1rem 1.1rem 1.25rem; border-top: 4px solid var(--terracotta);
    transition: transform .25s;
}
.famille:hover { transform: translateY(-4px); }
.famille h3 { font-size: 1.3rem; }
.famille p { margin: .3rem 0 .6rem; color: var(--brun-doux); font-size: .95rem; }
.nombre { color: var(--terracotta-fonce); font-weight: 700; font-size: .9rem; }

@media (max-width: 760px) {
    .hero { padding-top: 2.5rem; }
    .logo-hero { width: 140px; height: 140px; margin-bottom: 1.25rem; }
    .familles { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1rem; }
}
</style>
