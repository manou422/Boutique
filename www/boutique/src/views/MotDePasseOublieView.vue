<!-- « Mot de passe oublié » : on reçoit par e-mail un lien valable une heure. -->
<template>
    <section class="section">
        <form class="carte-form" @submit.prevent="demander">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Mot de passe oublié</h2>

            <template v-if="!envoye">
                <p class="intro">Indiquez votre adresse : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
                <label for="o-email">E-mail</label>
                <input id="o-email" type="email" v-model.trim="email" required autocomplete="email" autofocus>
                <p v-if="message" class="erreur">{{ message }}</p>
                <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Envoi…' : 'Recevoir le lien' }}</button>
            </template>

            <template v-else>
                <p class="succes">C'est envoyé !</p>
                <p class="intro">
                    Si un compte existe pour <strong>{{ email }}</strong>, un e-mail vient de partir avec le lien
                    (valable une heure). Pensez à regarder dans les courriers indésirables.
                </p>
            </template>

            <div class="liens">
                <RouterLink to="/connexion">Retour à la connexion</RouterLink>
            </div>
        </form>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import config from '../config.js'
import { api } from '../utils/api.js'

const route = useRoute()
const email = ref(String(route.query.email || ''))
const envoye = ref(false)
const message = ref('')
const envoi = ref(false)

async function demander() {
    envoi.value = true
    message.value = ''
    try {
        await api('/api/compte/oubli', { method: 'POST', corps: { email: email.value } })
        envoye.value = true
    } catch (e) {
        message.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>
