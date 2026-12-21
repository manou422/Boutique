<!-- Liste d'attente : l'e-mail est envoyé au serveur (POST /api/inscription),
     qui l'enregistre dans liste-attente.csv. -->
<template>
    <section class="section">
        <div class="attente">
            <h2 class="titre-section">Liste d'attente</h2>
            <p>La boutique ouvre bientôt. Laissez votre e-mail pour être prévenu·e du lancement
                et découvrir les nouvelles pièces en avant-première.</p>

            <form v-if="statut !== 'ok'" class="formulaire" @submit.prevent="inscrire">
                <label for="email" class="cache">Votre e-mail</label>
                <input id="email" type="email" v-model.trim="email" placeholder="votre@email.fr" required autocomplete="email">
                <!-- Champ piège anti-robots : invisible pour les humains. -->
                <input type="text" v-model="piege" class="piege" tabindex="-1" autocomplete="off" aria-hidden="true">
                <button class="btn" type="submit" :disabled="statut === 'envoi'">
                    {{ statut === 'envoi' ? 'Envoi…' : 'Me prévenir' }}
                </button>
            </form>
            <p v-if="statut === 'ok'" class="message ok">Merci ! Vous serez prévenu·e dès l'ouverture 🧵</p>
            <p v-if="statut === 'erreur'" class="message erreur">{{ messageErreur }}</p>
            <p class="petit">Votre e-mail sert uniquement à vous prévenir du lancement. Aucun spam, promis.</p>
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { mailListeAttente } from '../utils/contact.js'

const email = ref('')
const piege = ref('')
const statut = ref('')          // '', 'envoi', 'ok' ou 'erreur'
const messageErreur = ref('')

async function inscrire() {
    statut.value = 'envoi'
    let reponse
    try {
        reponse = await fetch('/api/inscription', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.value, site_web: piege.value })
        })
    } catch {
        // Serveur injoignable : on bascule sur un e-mail prérempli.
        window.location.href = mailListeAttente(email.value)
        statut.value = 'ok'
        return
    }

    const donnees = await reponse.json().catch(() => ({}))
    if (donnees.ok) {
        statut.value = 'ok'
    } else {
        statut.value = 'erreur'
        messageErreur.value = donnees.message || 'Une erreur est survenue, réessayez plus tard.'
    }
}
</script>

<style scoped>
.attente {
    text-align: center; max-width: 720px; margin: 0 auto;
    background: var(--beige); border-radius: 24px; padding: 3rem 1.5rem;
    border: 2px dashed var(--sable);
}
.formulaire { display: flex; gap: .6rem; max-width: 480px; margin: 1.5rem auto .5rem; }
input[type=email] {
    flex: 1; min-width: 0; padding: .8em 1.2em; border-radius: 999px;
    border: 1px solid var(--sable); background: var(--lin-clair); font: 1rem var(--texte); color: var(--brun);
}
input:focus { outline: 2px solid var(--terracotta); outline-offset: 1px; }
.piege { position: absolute; left: -9999px; }
.message { font-weight: 700; }
.ok { color: var(--terracotta-fonce); font-size: 1.1rem; }
.erreur { color: #a3261b; }
.cache { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

@media (max-width: 760px) {
    .formulaire { flex-direction: column; }
}
</style>
