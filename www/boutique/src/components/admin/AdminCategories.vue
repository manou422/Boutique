<!-- Onglet « Catégories » : ajouter, renommer, réordonner, supprimer
     (une catégorie ne peut être supprimée que si elle est vide). -->
<template>
    <div>
        <form class="carte-admin" @submit.prevent="ajouter">
            <h3>Nouvelle catégorie</h3>
            <div class="ligne-champs">
                <div class="champ">
                    <label for="c-nom">Nom *</label>
                    <input id="c-nom" type="text" v-model="nouvelle.nom" maxlength="100" required placeholder="ex. Trousses">
                </div>
                <div class="champ large">
                    <label for="c-intro">Phrase d'introduction</label>
                    <input id="c-intro" type="text" v-model="nouvelle.intro" maxlength="255" placeholder="ex. Pour tout ranger joliment.">
                </div>
                <button class="btn" type="submit">Ajouter</button>
            </div>
        </form>

        <p v-if="message" class="message-ok">{{ message }}</p>
        <p v-if="erreur" class="message-erreur">{{ erreur }}</p>

        <div class="carte-admin">
            <h3>Catégories</h3>
            <p v-if="!categories.length" class="vide">Aucune catégorie pour l'instant.</p>
            <ul class="liste">
                <li v-for="cat in categories" :key="cat.id" :class="{ glissee: glisser.enCours.value === cat }">
                    <template v-if="edition?.id === cat.id">
                        <div class="ligne-champs">
                            <div class="champ"><input type="text" v-model="edition.nom" maxlength="100" aria-label="Nom"></div>
                            <div class="champ large"><input type="text" v-model="edition.intro" maxlength="255" aria-label="Introduction"></div>
                            <div class="actions">
                                <button class="bouton-mini" @click="enregistrer">Enregistrer</button>
                                <button class="bouton-mini" @click="edition = null">Annuler</button>
                            </div>
                        </div>
                    </template>
                    <template v-else>
                        <button class="poignee" title="Glisser pour changer l'ordre"
                                aria-label="Changer l'ordre (glisser, ou flèches du clavier)"
                                @pointerdown="glisser.commencer($event, categories, cat)"
                                @keydown="glisser.clavier($event, categories, cat)">☰</button>
                        <div class="infos">
                            <strong>{{ cat.nom }}</strong>
                            <span class="compte">{{ cat.creations.length }} création(s) · /creations/{{ cat.slug }}</span>
                            <span class="intro">{{ cat.intro }}</span>
                        </div>
                        <div class="actions">
                            <button class="bouton-mini" @click="edition = { ...cat }">Modifier</button>
                            <button class="bouton-mini danger" @click="supprimer(cat)">Supprimer</button>
                        </div>
                    </template>
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { api } from '../../utils/api.js'
import { chargerCatalogue } from '../../stores/catalogue.js'
import { useGlisser } from '../../utils/glisser.js'

const categories = ref([])
const nouvelle = reactive({ nom: '', intro: '' })
const edition = ref(null)
const erreur = ref('')
const message = ref('')

async function charger() {
    try {
        categories.value = (await api('/api/admin/catalogue')).categories
    } catch (e) {
        erreur.value = e.message
    }
}
charger()

async function action(promesse, texteOk = '') {
    erreur.value = ''
    message.value = ''
    try {
        await promesse
        message.value = texteOk
        await charger()
        chargerCatalogue({ forcer: true })
        return true
    } catch (e) {
        erreur.value = e.message
        return false
    }
}

async function ajouter() {
    const ok = await action(api('/api/admin/categories', { method: 'POST', corps: { ...nouvelle } }),
        `La catégorie « ${nouvelle.nom} » a été ajoutée.`)
    if (ok) { nouvelle.nom = ''; nouvelle.intro = '' }
}

async function enregistrer() {
    const { id, nom, intro } = edition.value
    if (await action(api(`/api/admin/categories/${id}`, { method: 'PUT', corps: { nom, intro } }), 'Catégorie modifiée.')) {
        edition.value = null
    }
}

// Ordre : la poignée ☰ fait glisser la ligne ; on enregistre au lâcher.
const glisser = useGlisser((liste) => action(api('/api/admin/categories/ordre', {
    method: 'POST', corps: { ids: liste.map(c => c.id) }
})))

function supprimer(cat) {
    if (!confirm(`Supprimer la catégorie « ${cat.nom} » ?`)) return
    action(api(`/api/admin/categories/${cat.id}`, { method: 'DELETE' }), `La catégorie « ${cat.nom} » a été supprimée.`)
}
</script>

<style scoped>
h3 { font-size: 1.3rem; margin-bottom: .75rem; }
.ligne-champs { display: flex; gap: .75rem; align-items: flex-end; flex-wrap: wrap; width: 100%; }
.ligne-champs .champ { flex: 1 1 160px; margin-bottom: 0; }
.ligne-champs .champ.large { flex: 2 1 240px; }
.liste { list-style: none; margin: 0; padding: 0; }
.liste li { display: flex; align-items: center; gap: .9rem; padding: .7rem 0; border-top: 1px solid var(--beige); }
.liste li.glissee { background: var(--beige); border-radius: 8px; box-shadow: 0 4px 14px rgba(0, 0, 0, .12); }
.infos { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.compte { color: var(--brun-doux); font-size: .85rem; }
.intro { font-size: .9rem; }
.actions { display: flex; gap: .3rem; flex-wrap: wrap; }

@media (max-width: 760px) {
    .liste li { flex-wrap: wrap; }
}
</style>
