// ===================================================================
//  donnees-exemple.js — le contenu de départ de la base
// ===================================================================
//
//  Au tout premier démarrage, si la base ne contient encore aucune
//  catégorie, server.js y range ces exemples pour que le site ne soit
//  pas vide. Ensuite, tout se modifie depuis l'espace admin (/admin) :
//  ce fichier n'est plus jamais relu.

module.exports = [
    {
        nom: 'Chouchous',
        intro: 'Doux pour les cheveux, joyeux au poignet.',
        creations: [
            { nom: 'Chouchou en coton', description: 'Coton tout doux, élastique bien tenu.', prix: '3 €' }
        ]
    },
    {
        nom: 'Tote bags',
        intro: 'Solides, doublés, prêts pour le marché ou la plage.',
        creations: [
            { nom: 'Tote Bag en coton', description: 'Toile de coton épaisse, anses longues, poche intérieure.', prix: '10 €' }
        ]
    },
    {
        nom: 'Pochons',
        intro: 'Pour ranger, offrir ou emballer joliment.',
        creations: [
            { nom: 'Pochon à Cordon', description: 'Cordon coton, idéal pour emballer un cadeau.', prix: '10 €' }
        ]
    }
]
