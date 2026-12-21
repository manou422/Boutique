<!-- Onglet « Comptes » : les personnes inscrites sur le site. -->
<template>
    <div class="carte-admin">
        <h3>Comptes ({{ comptes.length }})</h3>
        <p v-if="message" class="message-erreur">{{ message }}</p>
        <p v-if="charge && !comptes.length" class="vide">Personne ne s'est encore inscrit.</p>
        <table v-else-if="comptes.length" class="tableau">
            <thead>
                <tr><th>Prénom</th><th>E-mail</th><th>Inscription</th><th>♥</th><th></th></tr>
            </thead>
            <tbody>
                <tr v-for="c in comptes" :key="c.id">
                    <td>{{ c.prenom || '—' }}</td>
                    <td>{{ c.email }} <span v-if="c.admin" class="etiquette">atelier</span></td>
                    <td>{{ c.cree_le }}</td>
                    <td>{{ c.favoris }}</td>
                    <td><button v-if="!c.admin" class="bouton-mini danger" @click="supprimer(c)">Supprimer</button></td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api.js'

const comptes = ref([])
const charge = ref(false)
const message = ref('')

async function charger() {
    try {
        comptes.value = (await api('/api/admin/comptes')).comptes
        charge.value = true
    } catch (e) {
        message.value = e.message
    }
}
charger()

async function supprimer(c) {
    if (!confirm(`Supprimer le compte ${c.email} et ses favoris ?`)) return
    try {
        await api(`/api/admin/comptes/${c.id}`, { method: 'DELETE' })
        await charger()
    } catch (e) {
        message.value = e.message
    }
}
</script>

<style scoped>
.tableau { width: 100%; border-collapse: collapse; font-size: .92rem; }
.tableau th { text-align: left; color: var(--brun-doux); font-weight: 600; padding: .4rem .5rem; border-bottom: 1px solid var(--sable); }
.tableau td { padding: .5rem; border-bottom: 1px solid var(--beige); word-break: break-word; }
.etiquette { background: var(--terracotta); color: #fff; border-radius: 6px; padding: 0 .45em; font-size: .75rem; }
@media (max-width: 760px) {
    .tableau th:nth-child(3), .tableau td:nth-child(3) { display: none; }
}
</style>
