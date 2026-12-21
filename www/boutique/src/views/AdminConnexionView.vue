<!-- Accès de secours à l'espace admin, avec le mot de passe du .env
     (ADMIN_MOT_DE_PASSE). La connexion normale se fait par /connexion,
     avec le compte de l'atelier. -->
<template>
    <section class="section">
        <form class="connexion" @submit.prevent="seConnecter">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Espace admin</h2>
            <p class="petit">Accès de secours avec le mot de passe du serveur.</p>
            <label for="mdp">Mot de passe</label>
            <input id="mdp" type="password" v-model="motDePasse" required autocomplete="current-password" autofocus>
            <p v-if="message" class="erreur">{{ message }}</p>
            <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Connexion…' : 'Se connecter' }}</button>
        </form>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import config from '../config.js'
import { api, ouvrirSession } from '../utils/api.js'

const router = useRouter()
const motDePasse = ref('')
const message = ref('')
const envoi = ref(false)

async function seConnecter() {
    envoi.value = true
    message.value = ''
    try {
        const { jeton } = await api('/api/admin/connexion', { method: 'POST', corps: { motDePasse: motDePasse.value } })
        ouvrirSession(jeton, { email: null, prenom: '', admin: true })
        router.push('/admin')
    } catch (e) {
        message.value = e.message
    } finally {
        envoi.value = false
    }
}
</script>

<style scoped>
.connexion {
    max-width: 360px; margin: 0 auto; text-align: center;
    background: var(--lin-clair); border-radius: var(--rayon); box-shadow: var(--ombre);
    padding: 2rem 1.5rem; display: flex; flex-direction: column; gap: .6rem;
}
.connexion img { width: 90px; height: 90px; margin: 0 auto .5rem; }
h2 { margin-bottom: .5rem; }
label { text-align: left; font-weight: 600; font-size: .9rem; }
input {
    padding: .7em 1em; border-radius: 10px; border: 1px solid var(--sable);
    background: #fff; font: 1rem var(--texte); color: var(--brun);
}
input:focus { outline: 2px solid var(--terracotta); outline-offset: 1px; }
.erreur { color: #a3261b; font-weight: 700; margin: 0; }
.btn { margin-top: .5rem; }
</style>
