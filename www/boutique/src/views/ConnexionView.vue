<!-- Connexion à un compte (clientes et atelier). Après la connexion, on
     revient à la page d'où l'on venait (?retour=/creations…). -->
<template>
    <section class="section">
        <form class="carte-form" @submit.prevent="seConnecter">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Se connecter</h2>
            <p v-if="route.query.raison === 'favoris'" class="intro">
                Connectez-vous pour garder vos coups de cœur ♡
            </p>

            <label for="c-email">E-mail</label>
            <input id="c-email" type="email" v-model.trim="email" required autocomplete="email" autofocus>
            <label for="c-mdp">Mot de passe</label>
            <input id="c-mdp" type="password" v-model="motDePasse" required autocomplete="current-password">

            <p v-if="message" class="erreur">{{ message }}</p>
            <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Connexion…' : 'Se connecter' }}</button>

            <div class="liens">
                <RouterLink :to="{ path: '/mot-de-passe-oublie', query: { email: email || undefined } }">Mot de passe oublié ?</RouterLink>
                <span>Pas encore de compte ?
                    <RouterLink :to="{ path: '/inscription', query: route.query }">Créer un compte</RouterLink></span>
            </div>
        </form>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import config from '../config.js'
import { api, ouvrirSession } from '../utils/api.js'
import { adresseRetour } from '../utils/retour.js'

const route = useRoute()
const router = useRouter()
const email = ref('')
const motDePasse = ref('')
const message = ref('')
const envoi = ref(false)

async function seConnecter() {
    envoi.value = true
    message.value = ''
    try {
        const d = await api('/api/compte/connexion', { method: 'POST', corps: { email: email.value, motDePasse: motDePasse.value } })
        ouvrirSession(d.jeton, d.compte)
        router.replace(adresseRetour(route, d.compte))
    } catch (e) {
        message.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>
