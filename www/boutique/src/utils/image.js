// ===================================================================
//  image.js — réduction des photos avant envoi
// ===================================================================
//
//  Une photo de téléphone fait 4 à 6 Mo pour 4 000 px de large, que le
//  site n'utilise jamais. On la redessine ici, dans le navigateur, à
//  1 400 px au plus, en JPEG : le serveur ne reçoit jamais l'original,
//  et la galerie reste rapide sur mobile.

const TAILLE_MAX = 1400
const QUALITE = 0.85

// Reçoit un fichier choisi dans un <input type="file">, renvoie une
// « data URL » JPEG prête à être envoyée au serveur.
export async function reduireImage(fichier) {
    if (!fichier.type.startsWith('image/')) throw new Error("Ce fichier n'est pas une image.")

    // createImageBitmap applique l'orientation du téléphone (photo prise
    // en portrait) ; sinon les photos arriveraient couchées.
    const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' })
        .catch(() => { throw new Error("Cette image n'a pas pu être lue (format HEIC ? Essayez en JPEG).") })

    const echelle = Math.min(1, TAILLE_MAX / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * echelle)
    canvas.height = Math.round(image.height * echelle)
    const ctx = canvas.getContext('2d')
    // Fond clair : une image PNG transparente ne deviendra pas noire en JPEG.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close?.()

    return canvas.toDataURL('image/jpeg', QUALITE)
}
