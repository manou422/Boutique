<!-- Mon compte : favoris, changement de mot de passe, déconnexion,
     suppression du compte. -->
<template>
    <section class="section">
        <div class="carte-form">
            <img :src="config.logo" alt="" class="logo-rond" width="90" height="90">
            <h2>Bonjour{{ compte?.prenom ? ' ' + compte.prenom : '' }} !</h2>
            <p class="intro">{{ compte?.email }}</p>
            <RouterLink to="/favoris" class="btn">Mes favoris ({{ nombreFavoris }})</RouterLink>
            <RouterLink v-if="estAdmin" to="/admin" class="btn btn-ligne">Espace admin</RouterLink>
            <button type="button" class="btn btn-ligne" @click="seDeconnecter">Se déconnecter</button>
        </div>

        <form class="carte-form bloc" @submit.prevent="changerMotDePasse">
            <h3>Changer de mot de passe</h3>
            <label for="m-actuel">Mot de passe actuel</label>
            <input id="m-actuel" type="password" v-model="actuel" required autocomplete="current-password">
            <label for="m-nouveau">Nouveau mot de passe</label>
            <input id="m-nouveau" type="password" v-model="nouveau" required minlength="8" autocomplete="new-password">
            <p class="aide">8 caractères minimum. Vos autres appareils seront déconnectés.</p>
            <p v-if="messageMdp" :class="mdpOk ? 'succes' : 'erreur'">{{ messageMdp }}</p>
            <button class="btn" type="submit" :disabled="envoiMdp">{{ envoiMdp ? 'Enregistrement…' : 'Changer' }}</button>
        </form>

        <form v-if="!estAdmin" class="carte-form bloc" @submit.prevent="supprimer">
            <h3>Supprimer mon compte</h3>
            <p class="intro">Votre compte et vos favoris seront effacés définitivement.</p>
            <label for="s-mdp">Mot de passe, pour confirmer</label>
            <input id="s-mdp" type="password" v-model="mdpSuppression" required autocomplete="current-password">
            <p v-if="messageSuppr" class="erreur">{{ messageSuppr }}</p>
            <button class="btn btn-ligne danger" type="submit" :disabled="envoiSuppr">Supprimer mon compte</button>
        </form>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import config from '../config.js'
import { api, compte, estAdmin, ouvrirSession, fermerSession } from '../utils/api.js'
import { nombreFavoris } from '../stores/favoris.js'

const router = useRouter()

function seDeconnecter() {
    fermerSession()
    router.push('/')
}

const actuel = ref('')
const nouveau = ref('')
const messageMdp = ref('')
const mdpOk = ref(false)
const envoiMdp = ref(false)

async function changerMotDePasse() {
    envoiMdp.value = true
    messageMdp.value = ''
    try {
        const d = await api('/api/compte/mot-de-passe', { method: 'PUT', corps: { actuel: actuel.value, nouveau: nouveau.value } })
        ouvrirSession(d.jeton, compte.value)
        mdpOk.value = true
        messageMdp.value = 'Mot de passe changé.'
        actuel.value = nouveau.value = ''
    } catch (e) {
        mdpOk.value = false
        messageMdp.value = e.message
    } finally {
        envoiMdp.value = false
    }
}

const mdpSuppression = ref('')
const messageSuppr = ref('')
const envoiSuppr = ref(false)

async function supprimer() {
    if (!confirm('Supprimer définitivement votre compte et vos favoris ?')) return
    envoiSuppr.value = true
    messageSuppr.value = ''
    try {
        await api('/api/compte', { method: 'DELETE', corps: { motDePasse: mdpSuppression.value } })
        fermerSession()
        router.push('/')
    } catch (e) {
        messageSuppr.value = e.message
    } finally {
        envoiSuppr.value = false
    }
}
</script>

<style scoped>
.bloc { margin-top: 1.5rem; }
h3 { font-size: 1.2rem; margin-bottom: .3rem; }
.danger { color: #a3261b; border-color: #d9a39b; }
.danger:hover { background: #a3261b; color: #fff; border-color: #a3261b; }
</style>
