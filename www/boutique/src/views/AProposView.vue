<!-- À propos : une introduction et trois blocs (fait main, tissus
     choisis, petites séries). Les textes viennent du serveur : l'atelier
     les modifie dans l'admin (onglet « À propos »). -->
<template>
    <section class="section apropos">
        <h2 class="titre-section">À propos</h2>
        <template v-if="apropos">
            <p class="intro">{{ apropos.intro }}</p>
            <ul class="valeurs">
                <li v-for="(v, i) in apropos.valeurs" :key="i">
                    <span class="pastille">{{ PASTILLES[i] }}</span>
                    <div><strong>{{ v.titre }}</strong><br><span class="texte">{{ v.texte }}</span></div>
                </li>
            </ul>
        </template>
        <p v-else-if="erreur" class="intro">{{ erreur }}</p>
        <div class="action">
            <RouterLink to="/creations" class="btn">Découvrir les créations</RouterLink>
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../utils/api.js'

// L'icône de chaque bloc, dans l'ordre.
const PASTILLES = ['✂', '❀', '∞']

const apropos = ref(null)
const erreur = ref('')
api('/api/textes/apropos')
    .then(d => { apropos.value = d.apropos })
    .catch(e => { erreur.value = e.message })
</script>

<style scoped>
.apropos { max-width: 760px; }
.intro { text-align: center; font-size: 1.1rem; margin: 1.5rem 0 0; white-space: pre-line; }
.texte { white-space: pre-line; }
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
