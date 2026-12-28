<!-- À propos : fait main, tissus choisis, petites séries. -->
<template>
    <section class="section apropos">
        <h2 class="titre-section">À propos</h2>
        <p class="intro">
            Chaque pièce de {{ config.atelier }} est imaginée, coupée et cousue à la main,
            dans mon petit atelier. Pas d'usine, pas de stock immense : juste du temps,
            du soin et l'envie de créer des objets qui durent.
        </p>
        <ul class="valeurs">
            <li>
                <span class="pastille">✂</span>
                <div><strong>Fait main</strong><br>Du patron à la dernière couture, tout est réalisé à la main.</div>
            </li>
            <li>
                <span class="pastille">❀</span>
                <div><strong>Tissus choisis</strong><br>Lin, coton, gaze… sélectionnés pour leur douceur et leur tenue, souvent issus de fins de rouleaux. La plupart viennent du Marché Saint-Pierre, à Paris.</div>
            </li>
            <li>
                <span class="pastille">∞</span>
                <div><strong>Petites séries</strong><br>Quelques exemplaires par modèle : quand c'est parti, c'est parti !</div>
            </li>
        </ul>
        <div class="action">
            <RouterLink to="/creations" class="btn">Découvrir les créations</RouterLink>
        </div>
    </section>
</template>

<script setup>
import config from '../config.js'
</script>

<style scoped>
.apropos { max-width: 760px; }
.intro { text-align: center; font-size: 1.1rem; margin: 1.5rem 0 0; }
.valeurs { list-style: none; padding: 0; margin: 2rem 0 2.5rem; display: grid; gap: 1rem; }
.valeurs li {
    display: flex; gap: 1rem; align-items: flex-start;
    background: var(--lin-clair); border-radius: var(--rayon); padding: 1rem 1.25rem;
    box-shadow: var(--ombre);
}
.pastille {
    flex: 0 0 44px; height: 44px; border-radius: 50%;
    background: var(--terracotta); color: #fff;
    display: grid; place-items: center; font-size: 1.2rem;
}
.action { text-align: center; }
</style>
