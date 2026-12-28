<!-- Onglet « À propos » : modifier les textes de la page À propos
     (l'introduction et les trois blocs ; les icônes ne changent pas). -->
<template>
    <form v-if="apropos" class="carte-admin" @submit.prevent="enregistrer">
        <h3>Page « À propos »</h3>
        <div class="champ">
            <label for="ap-intro">Introduction *</label>
            <textarea id="ap-intro" v-model="apropos.intro" maxlength="1500" required rows="4"></textarea>
        </div>
        <fieldset v-for="(v, i) in apropos.valeurs" :key="i" class="bloc">
            <legend><span class="pastille">{{ PASTILLES[i] }}</span> Bloc {{ i + 1 }}</legend>
            <div class="champ">
                <label :for="'ap-titre-' + i">Titre *</label>
                <input :id="'ap-titre-' + i" type="text" v-model="v.titre" maxlength="80" required>
            </div>
            <div class="champ">
                <label :for="'ap-texte-' + i">Texte *</label>
                <textarea :id="'ap-texte-' + i" v-model="v.texte" maxlength="800" required rows="3"></textarea>
            </div>
        </fieldset>
        <p class="aide">Les retours à la ligne sont gardés tels quels sur la page.</p>
        <p v-if="message" class="message-ok">{{ message }}</p>
        <p v-if="erreur" class="message-erreur">{{ erreur }}</p>
        <div class="boutons">
            <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Enregistrement…' : 'Enregistrer' }}</button>
            <RouterLink to="/a-propos" class="btn btn-ligne" target="_blank">Voir la page</RouterLink>
        </div>
    </form>
    <p v-else-if="erreur" class="message-erreur">{{ erreur }}</p>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api.js'

const PASTILLES = ['✂', '❀', '∞']

const apropos = ref(null)
const message = ref('')
const erreur = ref('')
const envoi = ref(false)

api('/api/textes/apropos')
    .then(d => { apropos.value = d.apropos })
    .catch(e => { erreur.value = e.message })

async function enregistrer() {
    envoi.value = true
    message.value = ''
    erreur.value = ''
    try {
        const d = await api('/api/admin/textes/apropos', { method: 'PUT', corps: apropos.value })
        apropos.value = d.apropos
        message.value = 'Page « À propos » enregistrée.'
    } catch (e) {
        erreur.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>

<style scoped>
h3 { font-size: 1.3rem; margin-bottom: .75rem; }
.bloc { border: 1px solid var(--beige); border-radius: 12px; padding: .75rem 1rem .25rem; margin: 0 0 1rem; }
.bloc legend { font-weight: 700; padding: 0 .4rem; display: flex; align-items: center; gap: .5rem; }
.pastille {
    width: 30px; height: 30px; border-radius: 50%; background: var(--terracotta); color: #fff;
    display: inline-grid; place-items: center; font-size: .95rem;
}
.aide { font-size: .85rem; color: var(--brun-doux); margin: 0 0 .75rem; }
.boutons { display: flex; gap: .75rem; flex-wrap: wrap; }
</style>
