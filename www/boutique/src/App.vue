<!-- ===================================================================
      App.vue — le cadre commun à tous les écrans
     ===================================================================
      L'en-tête et le pied de page ne bougent pas ; entre les deux, le
      routeur insère l'écran de l'adresse courante. -->
<template>
    <EnTete />
    <main>
        <RouterView />
    </main>
    <PiedDePage />
</template>

<script setup>
import EnTete from './components/EnTete.vue'
import PiedDePage from './components/PiedDePage.vue'
</script>

<style>
/* Seul bloc <style> non « scoped » du projet : ses règles valent pour
   toute l'application (couleurs, polices, boutons, titres). */

/* ===== Palette : lin, beige rosé, terracotta rose — accordée au logo ===== */
:root {
    --lin: #f5eee9;
    --lin-clair: #fbf7f4;
    --beige: #ecdcd5;
    --sable: #d6bcb2;
    --terracotta: #b06e64;        /* le rose ancien du cercle et du tissu du logo */
    --terracotta-fonce: #8c4f47;
    --brun: #4d3a38;              /* le brun des traits et du texte du logo */
    --brun-doux: #7f6662;
    --rayon: 14px;
    --ombre: 0 6px 20px rgba(77, 58, 56, .08);
    --titre: "Fraunces", Georgia, serif;
    --texte: "Nunito Sans", system-ui, sans-serif;
}

* { box-sizing: border-box; }

body {
    margin: 0;
    font-family: var(--texte);
    color: var(--brun);
    line-height: 1.6;
    background-color: var(--lin);
    /* léger grain façon toile de lin */
    background-image:
        repeating-linear-gradient(0deg, rgba(77, 58, 56, .025) 0 1px, transparent 1px 3px),
        repeating-linear-gradient(90deg, rgba(77, 58, 56, .02) 0 1px, transparent 1px 4px);
}

#app { min-height: 100vh; display: flex; flex-direction: column; }
main { flex: 1; }

h1, h2, h3, h4 { font-family: var(--titre); font-weight: 600; line-height: 1.2; margin: 0; }
a { color: var(--terracotta-fonce); }
img { max-width: 100%; display: block; }

/* ===== Boutons ===== */
.btn {
    display: inline-block;
    background: var(--terracotta);
    color: #fff;
    border: 2px solid var(--terracotta);
    border-radius: 999px;
    padding: .75em 1.5em;
    font: 700 1rem var(--texte);
    text-decoration: none;
    cursor: pointer;
    transition: background .2s, transform .2s;
}
.btn:hover { background: var(--terracotta-fonce); border-color: var(--terracotta-fonce); transform: translateY(-1px); }
.btn:disabled { opacity: .6; cursor: wait; }
.btn-ligne { background: transparent; color: var(--terracotta-fonce); }
.btn-ligne:hover { color: #fff; }
.btn-petit { padding: .55em 1.1em; font-size: .9rem; }

/* ===== Sections et titres ===== */
.section { max-width: 1100px; margin: 0 auto; padding: 4rem 1.25rem; }
.titre-section { font-size: clamp(1.8rem, 4vw, 2.4rem); text-align: center; }
.titre-section::after {
    content: ""; display: block; width: 60px; margin: .7rem auto 0;
    border-top: 3px dashed var(--terracotta);
}
.sous-titre { text-align: center; color: var(--brun-doux); margin: .8rem 0 2rem; }
.petit { font-size: .85rem; color: var(--brun-doux); }

/* Le logo est carré avec des coins beiges : on le découpe en rond. */
.logo-rond { border-radius: 50%; aspect-ratio: 1; object-fit: cover; }

/* Les petits formulaires centrés : connexion, inscription, mot de passe… */
.carte-form {
    max-width: 400px; margin: 0 auto; text-align: center;
    background: var(--lin-clair); border-radius: var(--rayon); box-shadow: var(--ombre);
    padding: 2rem 1.5rem; display: flex; flex-direction: column; gap: .6rem;
}
.carte-form > img { width: 90px; height: 90px; margin: 0 auto .5rem; }
.carte-form h2 { margin-bottom: .3rem; }
.carte-form .intro { color: var(--brun-doux); margin: 0 0 .5rem; font-size: .95rem; }
.carte-form label { text-align: left; font-weight: 600; font-size: .9rem; }
.carte-form input[type=email], .carte-form input[type=password], .carte-form input[type=text] {
    padding: .7em 1em; border-radius: 10px; border: 1px solid var(--sable);
    background: #fff; font: 1rem var(--texte); color: var(--brun); width: 100%;
}
.carte-form input:focus { outline: 2px solid var(--terracotta); outline-offset: 1px; }
.carte-form .aide { text-align: left; color: var(--brun-doux); font-size: .8rem; margin: -.3rem 0 0; }
.carte-form .erreur { color: #a3261b; font-weight: 700; margin: 0; }
.carte-form .succes { color: #3d6b35; font-weight: 700; margin: 0; }
.carte-form .btn { margin-top: .5rem; }
.carte-form .liens { display: flex; flex-direction: column; gap: .4rem; margin-top: .6rem; font-size: .92rem; }
.carte-form .liens a { color: var(--terracotta-fonce); font-weight: 600; }
.carte-form .piege { position: absolute; left: -9999px; }   /* champ piège à robots */

@media (max-width: 760px) {
    .section { padding: 3rem 1.25rem; }
}
</style>
