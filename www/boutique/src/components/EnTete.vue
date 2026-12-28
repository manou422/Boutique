<!-- L'en-tête : nom de l'atelier et menu, replié en « burger » sur mobile. -->
<template>
    <header class="topbar" :class="{ ouvert: menuOuvert }">
        <RouterLink to="/" class="logo">
            <img :src="config.logo" alt="" width="64" height="64">
            <span class="nom">{{ config.atelier }}</span>
        </RouterLink>
        <button class="burger" @click="menuOuvert = !menuOuvert" :aria-expanded="menuOuvert" aria-label="Menu">
            <span></span><span></span><span></span>
        </button>
        <nav class="menu">
            <RouterLink to="/creations">Créations</RouterLink>
            <RouterLink to="/favoris" class="menu-favoris" :aria-label="'Mes favoris (' + nombreFavoris + ')'">
                Favoris<span v-if="nombreFavoris" class="pastille">{{ nombreFavoris }}</span>
            </RouterLink>
            <RouterLink to="/a-propos">À propos</RouterLink>
            <RouterLink to="/liste-attente">Liste d'attente</RouterLink>
            <a :href="urlInstagram" target="_blank" rel="noopener" class="menu-insta">Instagram</a>
            <!-- Pas connectée : « Se connecter » (la page propose aussi l'inscription
                 et le mot de passe oublié). Connectée : son compte et la déconnexion. -->
            <template v-if="estConnectee">
                <RouterLink v-if="aUnCompte" to="/mon-compte">Mon compte</RouterLink>
                <button type="button" class="menu-connexion" @click="seDeconnecter">Se déconnecter</button>
            </template>
            <RouterLink v-else :to="{ path: '/connexion', query: retourIci }" class="menu-connexion">Se connecter</RouterLink>
            <!-- Visible seulement quand l'atelier est connecté :
                 « Voir le site » depuis l'admin, « Espace admin » depuis le site. -->
            <template v-if="estAdmin">
                <RouterLink v-if="dansAdmin" to="/" class="menu-admin">Voir le site</RouterLink>
                <RouterLink v-else to="/admin" class="menu-admin">Espace admin</RouterLink>
            </template>
        </nav>
    </header>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import config from '../config.js'
import { urlInstagram } from '../utils/contact.js'
import { estConnectee, estAdmin, aUnCompte, fermerSession } from '../utils/api.js'
import { nombreFavoris } from '../stores/favoris.js'

const menuOuvert = ref(false)
// Le menu mobile se referme dès qu'on change de page.
const route = useRoute()
watch(() => route.fullPath, () => { menuOuvert.value = false })

const dansAdmin = computed(() => route.path.startsWith('/admin'))
// Après la connexion, on revient sur la page où l'on était.
const pagesComptes = ['/connexion', '/inscription', '/mot-de-passe-oublie', '/nouveau-mot-de-passe']
const retourIci = computed(() =>
    route.path === '/' || pagesComptes.includes(route.path) ? {} : { retour: route.fullPath })

const router = useRouter()
function seDeconnecter() {
    fermerSession()
    menuOuvert.value = false
    router.push('/')   // toujours vers l'accueil après la déconnexion
}
</script>

<style scoped>
.topbar {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between;
    padding: .8rem 1.25rem;
    background: rgba(250, 246, 239, .94);
    backdrop-filter: blur(6px);
    border-bottom: 1px dashed var(--sable);
}
/* Logo et nom toujours côte à côte, sur une seule ligne. */
.logo {
    display: flex; flex-direction: row; flex-wrap: nowrap; align-items: center; gap: .75rem;
    min-width: 0; color: var(--brun); text-decoration: none;
}
.logo img {
    flex: 0 0 auto; width: 64px; height: 64px;
    border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 1px var(--sable);
}
.logo .nom {
    font-family: var(--titre); font-size: 1.45rem; font-weight: 600;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.menu { display: flex; gap: 1.5rem; }
.menu a { color: var(--brun); text-decoration: none; font-weight: 600; }
.menu a:hover, .menu a.router-link-active { color: var(--terracotta); }
.menu .menu-insta { color: var(--terracotta); }
/* « Se déconnecter » est un bouton : même allure qu'un lien du menu. */
.menu button.menu-connexion {
    background: none; border: 0; padding: 0; cursor: pointer;
    font: inherit; font-weight: 600; color: var(--brun);
}
.menu button.menu-connexion:hover { color: var(--terracotta); }
.pastille {
    display: inline-grid; place-items: center; min-width: 1.35em; height: 1.35em; margin-left: .35em;
    padding: 0 .3em; border-radius: 999px; background: var(--terracotta); color: #fff;
    font-size: .75rem; font-weight: 700; vertical-align: .1em;
}
/* Le bouton admin a le même style que les boutons du site (« Voir les
   créations ») : fond rose terracotta, texte blanc en gras, bords arrondis.
   Sélecteur renforcé pour passer devant les règles des liens du menu. */
.menu a.menu-admin,
.menu a.menu-admin.router-link-active {
    background: var(--terracotta); color: #fff;
    border: 2px solid var(--terracotta); border-radius: 999px;
    padding: .45em 1.2em; font-weight: 700;
    transition: background .2s, transform .2s;
}
.menu a.menu-admin:hover {
    background: var(--terracotta-fonce); border-color: var(--terracotta-fonce); color: #fff;
    transform: translateY(-1px);
}
.menu { align-items: center; }
.burger { display: none; background: none; border: 0; padding: .4rem; cursor: pointer; }
.burger span { display: block; width: 24px; height: 2px; margin: 5px 0; background: var(--brun); transition: .2s; }

@media (max-width: 760px) {
    .burger { display: block; flex: 0 0 auto; }
    .logo { gap: .6rem; }
    .logo img { width: 54px; height: 54px; }
    .logo .nom { font-size: 1.25rem; }
    .menu {
        display: none; position: absolute; top: 100%; left: 0; right: 0;
        flex-direction: column; gap: 0; background: var(--lin-clair);
        border-bottom: 1px dashed var(--sable);
    }
    .menu a, .menu button.menu-connexion { padding: .9rem 1.25rem; border-top: 1px solid var(--beige); text-align: left; }
    .menu { align-items: stretch; }
    .menu a.menu-admin, .menu a.menu-admin:hover, .menu a.menu-admin.router-link-active {
        align-self: flex-start; margin: .6rem 1.25rem .9rem; transform: none;
    }
    .ouvert .menu { display: flex; }
    .ouvert .burger span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
    .ouvert .burger span:nth-child(2) { opacity: 0; }
    .ouvert .burger span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }
}
</style>
