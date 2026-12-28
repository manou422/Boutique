<!-- ===================================================================
      AdminView.vue — l'espace admin
     ===================================================================
      Six onglets, chacun avec sa propre adresse :
        /admin                  les créations
        /admin/categories       les catégories
        /admin/comptes          les comptes des clientes
        /admin/liste-attente    les inscrits
        /admin/interets         les clics « Ça m'intéresse »
        /admin/a-propos         les textes de la page À propos

      Cacher cette page ne protège rien : c'est le serveur qui refuse
      toute action admin sans jeton valide. -->
<template>
    <section class="section admin">
        <div class="barre">
            <h2>Espace admin</h2>
            <div class="barre-actions">
                <button class="btn btn-petit btn-ligne" @click="seDeconnecter">Se déconnecter</button>
            </div>
        </div>

        <nav class="onglets">
            <RouterLink to="/admin" :class="{ actif: onglet === 'creations' }">Créations</RouterLink>
            <RouterLink to="/admin/categories" :class="{ actif: onglet === 'categories' }">Catégories</RouterLink>
            <RouterLink to="/admin/comptes" :class="{ actif: onglet === 'comptes' }">Comptes</RouterLink>
            <RouterLink to="/admin/liste-attente" :class="{ actif: onglet === 'liste-attente' }">Liste d'attente</RouterLink>
            <RouterLink to="/admin/interets" :class="{ actif: onglet === 'interets' }">Intérêts</RouterLink>
            <RouterLink to="/admin/a-propos" :class="{ actif: onglet === 'a-propos' }">À propos</RouterLink>
        </nav>

        <AdminCreations v-if="onglet === 'creations'" />
        <AdminCategories v-else-if="onglet === 'categories'" />
        <AdminComptes v-else-if="onglet === 'comptes'" />
        <AdminListeAttente v-else-if="onglet === 'liste-attente'" />
        <AdminAPropos v-else-if="onglet === 'a-propos'" />
        <AdminInterets v-else />
    </section>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fermerSession } from '../utils/api.js'
import AdminComptes from '../components/admin/AdminComptes.vue'
import AdminCreations from '../components/admin/AdminCreations.vue'
import AdminCategories from '../components/admin/AdminCategories.vue'
import AdminListeAttente from '../components/admin/AdminListeAttente.vue'
import AdminInterets from '../components/admin/AdminInterets.vue'
import AdminAPropos from '../components/admin/AdminAPropos.vue'

const route = useRoute()
const router = useRouter()
const onglet = computed(() => route.params.onglet || 'creations')

function seDeconnecter() {
    fermerSession()
    router.push('/')
}
</script>

<style>
/* Styles partagés par les onglets de l'admin (non « scoped »,
   mais tous préfixés par .admin pour ne rien toucher au site public). */
.admin .carte-admin {
    background: var(--lin-clair); border-radius: var(--rayon); box-shadow: var(--ombre);
    padding: 1.25rem; margin-bottom: 1.25rem;
}
.admin .champ { display: flex; flex-direction: column; gap: .3rem; margin-bottom: .9rem; }
.admin .champ label { font-weight: 600; font-size: .9rem; }
.admin input[type=text], .admin input[type=url], .admin input[type=password], .admin textarea, .admin select {
    padding: .6em .8em; border-radius: 10px; border: 1px solid var(--sable);
    background: #fff; font: 1rem var(--texte); color: var(--brun); width: 100%;
}
.admin textarea { min-height: 90px; resize: vertical; }
.admin input:focus, .admin textarea:focus, .admin select:focus { outline: 2px solid var(--terracotta); outline-offset: 1px; }
.admin .bouton-mini {
    background: #fff; border: 1px solid var(--sable); color: var(--brun);
    border-radius: 8px; padding: .35em .7em; font: 600 .85rem var(--texte); cursor: pointer;
}
.admin .bouton-mini:hover:not(:disabled) { border-color: var(--brun); }
.admin .bouton-mini:disabled { opacity: .35; cursor: default; }
.admin .bouton-mini.danger { color: #a3261b; }
.admin .bouton-mini.danger:hover { border-color: #a3261b; background: #fbeeee; }
/* Poignée ☰ des listes : on l'attrape pour faire glisser la ligne.
   touch-action: none → sur téléphone, le doigt déplace la ligne au lieu
   de faire défiler la page. */
.admin .poignee {
    flex: 0 0 auto; background: none; border: 0; padding: .3em .35em;
    color: var(--brun-doux); font-size: 1.15rem; line-height: 1;
    cursor: grab; touch-action: none; user-select: none; border-radius: 6px;
}
.admin .poignee:hover, .admin .poignee:focus-visible { color: var(--brun); background: var(--beige); }
.admin .poignee:active { cursor: grabbing; }
.admin .message-erreur { color: #a3261b; font-weight: 700; }
.admin .message-ok { color: #3f7a4a; font-weight: 700; }
.admin .vide { color: var(--brun-doux); font-style: italic; }
</style>

<style scoped>
.barre { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem; }
.barre h2 { font-size: 2rem; }
.barre-actions { display: flex; gap: .5rem; flex-wrap: wrap; }
.onglets { display: flex; gap: .4rem; border-bottom: 2px solid var(--beige); margin-bottom: 1.5rem; flex-wrap: wrap; }
.onglets a {
    padding: .6em 1.1em; text-decoration: none; color: var(--brun-doux); font-weight: 700;
    border-radius: 10px 10px 0 0; margin-bottom: -2px; border-bottom: 2px solid transparent;
}
.onglets a.actif { color: var(--terracotta-fonce); border-bottom-color: var(--terracotta); background: var(--lin-clair); }
</style>
