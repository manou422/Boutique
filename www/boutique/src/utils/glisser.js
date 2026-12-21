// Glisser-déposer pour réordonner une liste de l'admin (souris et doigt).
//
// Dans le gabarit, la poignée (☰) de chaque ligne appelle :
//     @pointerdown="glisser.commencer($event, liste, element)"
//     @keydown="glisser.clavier($event, liste, element)"
// Pendant le glissement, la ligne change de place dans `liste` à mesure
// que le pointeur passe le milieu d'une voisine. Au lâcher, si l'ordre a
// changé, `enregistrer(liste)` est appelé une seule fois.
// Au clavier : flèches haut/bas sur la poignée = une place à la fois.
import { ref } from 'vue'

const milieu = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 }

export function useGlisser(enregistrer) {
    const enCours = ref(null)   // l'élément en train d'être glissé

    function commencer(e, liste, element) {
        if (e.button !== 0) return
        e.preventDefault()
        const poignee = e.currentTarget
        const ul = poignee.closest('ul')
        const avant = liste.map(x => x.id).join()
        enCours.value = element
        poignee.setPointerCapture(e.pointerId)

        const bouger = (ev) => {
            const lignes = ul.children
            const i = liste.indexOf(element)
            const prec = lignes[i - 1], suiv = lignes[i + 1]
            if (prec && ev.clientY < milieu(prec)) liste.splice(i - 1, 2, element, liste[i - 1])
            else if (suiv && ev.clientY > milieu(suiv)) liste.splice(i, 2, liste[i + 1], element)
        }
        const finir = () => {
            poignee.removeEventListener('pointermove', bouger)
            poignee.removeEventListener('pointerup', finir)
            poignee.removeEventListener('pointercancel', finir)
            enCours.value = null
            if (liste.map(x => x.id).join() !== avant) enregistrer(liste)
        }
        poignee.addEventListener('pointermove', bouger)
        poignee.addEventListener('pointerup', finir)
        poignee.addEventListener('pointercancel', finir)
    }

    function clavier(e, liste, element) {
        const i = liste.indexOf(element)
        const j = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
        if (j < 0 || j >= liste.length) return
        e.preventDefault()
        liste.splice(Math.min(i, j), 2, ...(j < i ? [element, liste[j]] : [liste[j], element]))
        enregistrer(liste)
    }

    return { enCours, commencer, clavier }
}
