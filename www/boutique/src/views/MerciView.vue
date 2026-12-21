<!-- Page de remerciement après un paiement PayPal (à indiquer comme
     « adresse de retour » dans le bouton PayPal : https://couture.alwaysdata.net/commande/merci). -->
<template>
    <section class="section">
        <div class="merci">
            <img :src="config.logo" alt="" class="logo-rond" width="110" height="110">
            <h2>Merci pour votre commande ! 💕</h2>
            <p>
                Votre paiement a bien été reçu. Vous allez recevoir un e-mail de confirmation de PayPal.
                Je prépare votre colis avec soin et je vous préviens dès qu'il part.
            </p>
            <p class="petit">Une question ? Écrivez-moi à <a :href="'mailto:' + config.email">{{ config.email }}</a>.</p>
            <RouterLink to="/creations" class="btn">Revenir aux créations</RouterLink>
        </div>
    </section>
</template>

<script setup>
import config from '../config.js'
import { chargerCatalogue } from '../stores/catalogue.js'

// La pièce achetée est peut-être maintenant « Épuisé » : on rafraîchit.
chargerCatalogue({ forcer: true })
</script>

<style scoped>
.merci {
    max-width: 600px; margin: 0 auto; text-align: center;
    background: var(--lin-clair); border-radius: 24px; box-shadow: var(--ombre); padding: 2.5rem 1.5rem;
}
.merci img { width: 110px; height: 110px; margin: 0 auto 1rem; }
h2 { font-size: 1.8rem; margin-bottom: 1rem; }
p { color: var(--brun-doux); }
.btn { margin-top: 1rem; }
</style>
