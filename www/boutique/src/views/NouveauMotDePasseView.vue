<!-- Page ouverte depuis le lien de l'e-mail « mot de passe oublié »
     (/nouveau-mot-de-passe?jeton=…). On est connectée juste après. -->
<template>
    <section class="section">
        <form class="carte-form" @submit.prevent="enregistrer">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Nouveau mot de passe</h2>

            <template v-if="jetonLien">
                <label for="n-mdp">Nouveau mot de passe</label>
                <input id="n-mdp" type="password" v-model="motDePasse" required minlength="8" autocomplete="new-password" autofocus>
                <label for="n-mdp2">Le même, une deuxième fois</label>
                <input id="n-mdp2" type="password" v-model="confirmation" required minlength="8" autocomplete="new-password">
                <p class="aide">8 caractères minimum.</p>
                <p v-if="message" class="erreur">{{ message }}</p>
                <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Enregistrement…' : 'Enregistrer' }}</button>
            </template>
            <p v-else class="erreur">Ce lien est incomplet. Recopiez-le en entier depuis l'e-mail, ou refaites une demande.</p>

            <div class="liens">
                <RouterLink to="/mot-de-passe-oublie">Recevoir un nouveau lien</RouterLink>
            </div>
        </form>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import config from '../config.js'
import { api, ouvrirSession } from '../utils/api.js'

const route = useRoute()
const router = useRouter()
const jetonLien = String(route.query.jeton || '')
const motDePasse = ref('')
const confirmation = ref('')
const message = ref('')
const envoi = ref(false)

async function enregistrer() {
    message.value = ''
    if (motDePasse.value !== confirmation.value) {
        message.value = 'Les deux mots de passe ne sont pas identiques.'
        return
    }
    envoi.value = true
    try {
        const d = await api('/api/compte/reinitialiser', { method: 'POST', corps: { jeton: jetonLien, motDePasse: motDePasse.value } })
        ouvrirSession(d.jeton, d.compte)
        router.replace(d.compte.admin ? '/admin' : '/mon-compte')
    } catch (e) {
        message.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>
