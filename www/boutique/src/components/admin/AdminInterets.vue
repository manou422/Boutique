<!-- Onglet « Intérêts » : les clics sur « Ça m'intéresse », pour voir
     quelles créations plaisent le plus. Chaque clic envoie aussi un e-mail
     de notification (si MAIL_MODE et NOTIFICATION_EMAIL sont réglés). -->
<template>
    <div>
        <p v-if="erreur" class="message-erreur">{{ erreur }}</p>
        <p v-if="charge && !notifications" class="avertissement">
            Les notifications par e-mail sont désactivées sur ce serveur : les clics sont comptés ici,
            mais aucun e-mail n'est envoyé (réglages MAIL_MODE et NOTIFICATION_EMAIL du fichier .env).
        </p>

        <div class="carte-admin">
            <h3>Les créations les plus demandées</h3>
            <p v-if="charge && !parCreation.length" class="vide">Personne n'a encore cliqué sur « Ça m'intéresse ».</p>
            <table v-if="parCreation.length">
                <thead><tr><th>Création</th><th>Clics</th><th>Dernier clic</th></tr></thead>
                <tbody>
                    <tr v-for="l in parCreation" :key="l.nom_creation">
                        <td>{{ l.nom_creation }}</td>
                        <td class="nombre">{{ l.clics }}</td>
                        <td class="date">{{ l.dernier }}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div v-if="recents.length" class="carte-admin">
            <div class="haut">
                <h3>Derniers clics</h3>
                <button class="bouton-mini danger" @click="toutEffacer">Tout effacer</button>
            </div>
            <ul class="recents">
                <li v-for="r in recents" :key="r.id"><span class="date">{{ r.clique_le }}</span> {{ r.nom_creation }}</li>
            </ul>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api.js'

const parCreation = ref([])
const recents = ref([])
const notifications = ref(true)
const charge = ref(false)
const erreur = ref('')

async function charger() {
    try {
        const d = await api('/api/admin/interets')
        parCreation.value = d.parCreation
        recents.value = d.recents
        notifications.value = d.notifications
        charge.value = true
        erreur.value = ''
    } catch (e) {
        erreur.value = e.message
    }
}
charger()

async function toutEffacer() {
    if (!confirm('Effacer tout l\'historique des clics ?')) return
    try {
        await api('/api/admin/interets', { method: 'DELETE' })
        await charger()
    } catch (e) {
        erreur.value = e.message
    }
}
</script>

<style scoped>
h3 { font-size: 1.3rem; margin-bottom: .75rem; }
.haut { display: flex; justify-content: space-between; align-items: center; gap: .75rem; }
.avertissement { background: #fdf3e2; border: 1px solid #e9cf9f; border-radius: 10px; padding: .75rem 1rem; font-size: .9rem; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: .85rem; color: var(--brun-doux); padding: .4rem .3rem; }
td { border-top: 1px solid var(--beige); padding: .5rem .3rem; }
.nombre { font-weight: 700; color: var(--terracotta-fonce); }
.date { white-space: nowrap; color: var(--brun-doux); font-size: .9rem; }
.recents { list-style: none; margin: 0; padding: 0; }
.recents li { border-top: 1px solid var(--beige); padding: .4rem 0; }
.recents .date { margin-right: .6rem; }
</style>
