// Démarre les deux moitiés du projet d'un coup :
//   - le serveur Express        (server.js, port 3001)
//   - le site Vue avec Vite     (boutique/, port 5173)
//
// En production un seul programme fait les deux ; en développement Vite
// tourne à part pour offrir le rechargement instantané.
//
// Usage : npm run dev   (dans le dossier www), puis http://localhost:5173

const { spawn } = require('child_process')
const path = require('path')

const parties = [
    { nom: 'api ', couleur: '\x1b[36m', commande: 'npm start', cwd: __dirname },
    { nom: 'site', couleur: '\x1b[35m', commande: 'npm run dev', cwd: path.join(__dirname, 'boutique') },
]

const enfants = []
let arretEnCours = false

for (const partie of parties) {
    // Commande d'un bloc : sous Windows npm est un .cmd, qui exige le shell.
    const enfant = spawn(partie.commande, { cwd: partie.cwd, shell: true })
    enfants.push(enfant)

    // Chaque ligne est préfixée du nom de son programme, pour savoir qui parle.
    const prefixerVers = (flux) => (donnees) => {
        for (const ligne of donnees.toString().split('\n')) {
            if (ligne.trim()) flux.write(`${partie.couleur}[${partie.nom}]\x1b[0m ${ligne}\n`)
        }
    }
    enfant.stdout.on('data', prefixerVers(process.stdout))
    enfant.stderr.on('data', prefixerVers(process.stderr))

    // Si une moitié tombe, on arrête tout.
    enfant.on('exit', (code) => {
        if (arretEnCours) return
        console.error(`\n[${partie.nom}] s'est arrêté (code ${code}). Arrêt de l'ensemble.`)
        tuerTout()
        process.exit(code ?? 1)
    })
}

function tuerTout() {
    arretEnCours = true
    for (const e of enfants) if (e.exitCode === null) e.kill()
}

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => { tuerTout(); process.exit(0) })
}

console.log('Site sur http://localhost:5173 (API sur le port 3001)')
console.log('Ctrl+C arrête les deux.\n')
