<!-- Le pied de page : lien Instagram et mention de l'atelier. -->
<template>
    <footer class="pied">
        <img :src="config.logo" :alt="config.atelier" class="logo-rond" width="96" height="96">
        <a :href="urlInstagram" target="_blank" rel="noopener" class="insta">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
            </svg>
            @{{ config.instagram }}
        </a>
        <p>Suivez les coulisses de l'atelier et les nouveautés sur Instagram.</p>
        <p class="mention">© {{ annee }} {{ config.atelier }} — {{ config.slogan }}</p>
    </footer>
</template>

<script setup>
import config from '../config.js'
import { urlInstagram } from '../utils/contact.js'

const annee = new Date().getFullYear()
</script>

<style scoped>
.pied { background: var(--brun); color: var(--beige); text-align: center; padding: 2.5rem 1.25rem; }
.pied p { margin: .5rem 0; }
.pied img { width: 96px; height: 96px; margin: 0 auto 1rem; }
.mention { font-size: .85rem; color: var(--sable); }
.insta { display: inline-flex; align-items: center; gap: .5rem; color: #fff; font-weight: 700; font-size: 1.15rem; text-decoration: none; }
.insta:hover { color: var(--sable); }
</style>
