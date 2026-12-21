// ===================================================================
//  vite.config.js — réglages de Vite, l'outil qui fait tourner le site
// ===================================================================
//
//  En développement (`npm run dev`) Vite sert le site avec rechargement
//  instantané ; en production (`npm run build`) il compile tout dans
//  boutique/dist/, que le serveur Express distribue ensuite.
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    plugins: [vue()],
    server: {
        port: 5173,
        // En développement, le site est sur le port 5173 et le serveur
        // Express sur le 3001 : l'API et les photos envoyées depuis l'admin
        // sont réexpédiées vers le 3001. Le code écrit donc partout
        // fetch('/api/…'), sans jamais nommer de port.
        proxy: {
            '/api': 'http://localhost:3001',
            '/uploads': 'http://localhost:3001'
        }
    }
})
