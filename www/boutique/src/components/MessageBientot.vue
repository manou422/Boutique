<!-- Affiché quand aucune création n'est encore en ligne (accueil et galerie). -->
<template>
    <div class="bientot">
        <span class="icone" aria-hidden="true">🧵</span>
        <h3>Les créations arrivent bientôt !</h3>
        <p>
            Les premières pièces sont en cours de couture. Inscrivez-vous à la liste d'attente
            pour être prévenu·e dès leur mise en ligne, ou suivez l'atelier sur Instagram.
        </p>
        <div class="boutons">
            <RouterLink to="/liste-attente" class="btn">Être prévenu·e</RouterLink>
            <a :href="urlInstagram" target="_blank" rel="noopener" class="btn btn-ligne">@{{ config.instagram }}</a>
        </div>
    </div>
</template>

<script setup>
import config from '../config.js'
import { urlInstagram } from '../utils/contact.js'
</script>

<style scoped>
.bientot {
    max-width: 620px; margin: 0 auto; text-align: center;
    background: var(--lin-clair); border: 2px dashed var(--sable); border-radius: 24px;
    padding: 2.5rem 1.5rem;
}
.icone { font-size: 2.4rem; display: block; margin-bottom: .5rem; }
h3 { font-size: 1.5rem; }
p { color: var(--brun-doux); margin: .8rem 0 1.5rem; }
.boutons { display: flex; gap: .7rem; justify-content: center; flex-wrap: wrap; }
</style>
