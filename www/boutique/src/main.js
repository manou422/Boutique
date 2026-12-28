// ===================================================================
//  main.js — le démarrage du site
// ===================================================================
//
//  1. il déclare le plan du site : quelle adresse affiche quel écran ;
//  2. il démarre l'application Vue.
//
//  Chaque écran est un fichier de views/ ; chaque fichier .vue contient
//  son affichage (template), son code (script) et son style.
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import config from './config.js'
import AccueilView from './views/AccueilView.vue'
import CreationsView from './views/CreationsView.vue'
import AProposView from './views/AProposView.vue'
import ListeAttenteView from './views/ListeAttenteView.vue'
import AdminConnexionView from './views/AdminConnexionView.vue'
import AdminView from './views/AdminView.vue'
import MerciView from './views/MerciView.vue'
import FavorisView from './views/FavorisView.vue'
import ConnexionView from './views/ConnexionView.vue'
import InscriptionView from './views/InscriptionView.vue'
import MotDePasseOublieView from './views/MotDePasseOublieView.vue'
import NouveauMotDePasseView from './views/NouveauMotDePasseView.vue'
import MonCompteView from './views/MonCompteView.vue'
import { sessionPrete, estAdmin, aUnCompte, estConnectee } from './utils/api.js'

// `createWebHistory` donne de vraies adresses (/creations et non /#/creations).
// C'est ce qui oblige le serveur à renvoyer index.html sur toute adresse
// inconnue — voir la dernière route de server.js.
//
// `meta.titre` sert au titre de l'onglet (voir afterEach plus bas).
const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', component: AccueilView },
        // `:categorie?` : le point d'interrogation rend la partie facultative.
        // /creations montre tout, /creations/pochons seulement les pochons.
        { path: '/creations/:categorie?', component: CreationsView, meta: { titre: 'Créations' } },
        { path: '/a-propos', component: AProposView, meta: { titre: 'À propos' } },
        // Pages réservées aux personnes connectées (`meta.compte`).
        { path: '/favoris', component: FavorisView, meta: { titre: 'Mes favoris', compte: true } },
        { path: '/mon-compte', component: MonCompteView, meta: { titre: 'Mon compte', compte: true } },
        // Comptes : connexion, inscription, mot de passe oublié.
        { path: '/connexion', component: ConnexionView, meta: { titre: 'Se connecter', invitee: true } },
        { path: '/inscription', component: InscriptionView, meta: { titre: 'Créer un compte', invitee: true } },
        { path: '/mot-de-passe-oublie', component: MotDePasseOublieView, meta: { titre: 'Mot de passe oublié' } },
        { path: '/nouveau-mot-de-passe', component: NouveauMotDePasseView, meta: { titre: 'Nouveau mot de passe' } },
        { path: '/liste-attente', component: ListeAttenteView, meta: { titre: "Liste d'attente" } },
        // Page de remerciement : « adresse de retour » des boutons PayPal.
        { path: '/commande/merci', component: MerciView, meta: { titre: 'Merci !' } },
        // Espace admin, réservé au compte de l'atelier (`meta.admin`).
        // /admin/connexion : accès de secours avec le mot de passe du .env
        // (ADMIN_MOT_DE_PASSE), si l'e-mail de connexion ne marche pas.
        { path: '/admin/connexion', component: AdminConnexionView, meta: { titre: 'Connexion admin' } },
        { path: '/admin/:onglet(categories|comptes|liste-attente|interets|a-propos)?', component: AdminView, meta: { titre: 'Admin', admin: true } },
        // Adresse inconnue : retour à l'accueil plutôt qu'une page vide.
        { path: '/:inconnu(.*)*', redirect: '/' }
    ],
    // À chaque changement de page, on remonte en haut (ou on revient là où
    // on était avec le bouton « précédent » du navigateur).
    scrollBehavior: (to, from, positionSauvee) => positionSauvee || { top: 0 }
})

// Avant chaque changement de page : une page réservée renvoie vers la
// connexion (puis on y revient). C'est un confort d'affichage, pas une
// sécurité : le serveur refuse de toute façon tout ce qui est réservé.
router.beforeEach(async (to) => {
    await sessionPrete
    const versConnexion = (raison) => ({ path: '/connexion', query: { retour: to.fullPath, ...(raison ? { raison } : {}) } })
    if (to.meta.admin && !estAdmin.value) return versConnexion()
    if (to.meta.compte && !aUnCompte.value) return versConnexion(to.path === '/favoris' ? 'favoris' : undefined)
    if (to.meta.invitee && estConnectee.value) return estAdmin.value ? '/admin' : '/mon-compte'
    if (to.path === '/admin/connexion' && estAdmin.value) return '/admin'
})

// Après chaque changement de page, met à jour le titre de l'onglet.
router.afterEach((to) => {
    document.title = to.meta.titre
        ? `${to.meta.titre} — ${config.atelier}`
        : `${config.atelier} — Couture fait main`
})

createApp(App).use(router).mount('#app')
