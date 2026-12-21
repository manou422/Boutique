<!-- Onglet « Liste d'attente » : les inscrits, leur export pour un tableur,
     et la suppression d'une adresse (sur demande de la personne, par ex.). -->
<template>
    <div class="carte-admin">
        <div class="haut">
            <h3>{{ inscrits.length }} inscrit{{ inscrits.length > 1 ? 's' : '' }}</h3>
            <div class="boutons">
                <button class="bouton-mini" :disabled="!inscrits.length" @click="copier">{{ copie ? 'Copié !' : 'Copier les e-mails' }}</button>
                <button class="bouton-mini" :disabled="!inscrits.length" @click="exporter">Télécharger (Excel / CSV)</button>
            </div>
        </div>
        <p v-if="erreur" class="message-erreur">{{ erreur }}</p>
        <p v-if="!inscrits.length && !erreur" class="vide">Personne pour l'instant.</p>

        <table v-if="inscrits.length">
            <thead><tr><th>E-mail</th><th>Inscrit le</th><th></th></tr></thead>
            <tbody>
                <tr v-for="p in inscrits" :key="p.id">
                    <td>{{ p.email }}</td>
                    <td class="date">{{ p.inscrit_le }}</td>
                    <td class="fin"><button class="bouton-mini danger" @click="supprimer(p)">Retirer</button></td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../../utils/api.js'

const inscrits = ref([])
const erreur = ref('')
const copie = ref(false)

async function charger() {
    try {
        inscrits.value = (await api('/api/admin/liste-attente')).inscrits
        erreur.value = ''
    } catch (e) {
        erreur.value = e.message
    }
}
charger()

async function supprimer(p) {
    if (!confirm(`Retirer ${p.email} de la liste d'attente ?`)) return
    try {
        await api(`/api/admin/liste-attente/${p.id}`, { method: 'DELETE' })
        await charger()
    } catch (e) {
        erreur.value = e.message
    }
}

// Toutes les adresses séparées par des virgules : à coller dans le champ
// « Cci » d'un e-mail pour prévenir tout le monde du lancement.
async function copier() {
    await navigator.clipboard.writeText(inscrits.value.map(p => p.email).join(', '))
    copie.value = true
    setTimeout(() => { copie.value = false }, 2000)
}

// Fichier CSV (point-virgule, comme l'attend Excel en français), avec un
// BOM pour que les accents s'affichent correctement.
function exporter() {
    const lignes = ['E-mail;Inscrit le', ...inscrits.value.map(p => `${p.email};${p.inscrit_le}`)]
    const fichier = new Blob(['﻿' + lignes.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const lien = document.createElement('a')
    lien.href = URL.createObjectURL(fichier)
    lien.download = `liste-attente-${new Date().toISOString().slice(0, 10)}.csv`
    lien.click()
    URL.revokeObjectURL(lien.href)
}
</script>

<style scoped>
.haut { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .75rem; margin-bottom: .75rem; }
h3 { font-size: 1.3rem; }
.boutons { display: flex; gap: .4rem; flex-wrap: wrap; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: .85rem; color: var(--brun-doux); padding: .4rem .3rem; }
td { border-top: 1px solid var(--beige); padding: .5rem .3rem; word-break: break-all; }
.date { white-space: nowrap; color: var(--brun-doux); font-size: .9rem; word-break: normal; }
.fin { text-align: right; }
</style>
