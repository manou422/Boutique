<!-- Création d'un compte : prénom, e-mail, mot de passe. -->
<template>
    <section class="section">
        <form class="carte-form" @submit.prevent="sInscrire">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Créer un compte</h2>
            <p class="intro">Pour garder vos créations favorites, sur tous vos appareils.</p>

            <label for="i-prenom">Prénom</label>
            <input id="i-prenom" type="text" v-model.trim="prenom" maxlength="80" autocomplete="given-name" autofocus>
            <label for="i-email">E-mail</label>
            <input id="i-email" type="email" v-model.trim="email" required autocomplete="email">
            <label for="i-mdp">Mot de passe</label>
            <input id="i-mdp" type="password" v-model="motDePasse" required minlength="8" autocomplete="new-password">
            <p class="aide">8 caractères minimum.</p>
            <!-- Champ piège : invisible pour les personnes, rempli par les robots. -->
            <input class="piege" type="text" v-model="siteWeb" tabindex="-1" autocomplete="off" aria-hidden="true">

            <p v-if="message" class="erreur">{{ message }}</p>
            <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Création…' : 'Créer mon compte' }}</button>

            <p class="petit">Votre adresse sert uniquement à votre compte : pas de publicité, jamais transmise.</p>
            <div class="liens">
                <span>Déjà un compte ?
                    <RouterLink :to="{ path: '/connexion', query: route.query }">Se connecter</RouterLink></span>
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
const prenom = ref('')
const email = ref('')
const motDePasse = ref('')
const siteWeb = ref('')
const message = ref('')
const envoi = ref(false)

async function sInscrire() {
    envoi.value = true
    message.value = ''
    try {
        const d = await api('/api/compte/inscription', {
            method: 'POST',
            corps: { prenom: prenom.value, email: email.value, motDePasse: motDePasse.value, site_web: siteWeb.value }
        })
        ouvrirSession(d.jeton, d.compte)
        router.replace(adresseRetour(route, d.compte))
    } catch (e) {
        message.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>
