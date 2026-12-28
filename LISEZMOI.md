# Site vitrine ManuCreaCouture

Construit comme coutureGit : un site **Vue 3 + Vite + vue-router** (dossier `boutique/`), servi par un serveur **Express** relié à une base **MySQL** (`server.js`).

- Site public : accueil, créations par catégorie, à propos, liste d'attente.
- **Espace admin** sur **`/admin`** (pas de lien dans le menu, on tape l'adresse) : ajouter, modifier, masquer, réordonner et supprimer les créations et leurs photos, gérer les catégories, voir et exporter la liste d'attente.

```
www/
├── server.js              API + base MySQL + service du site compilé
├── donnees-exemple.js     créations d'exemple rangées dans la base au 1er démarrage
├── dev.js                 lance serveur + Vite d'un coup (npm run dev)
├── .env.example           modèle de configuration → à copier en .env
├── .env                   VOS RÉGLAGES (mots de passe) — jamais publié
├── uploads/               les photos envoyées depuis l'admin
│
└── boutique/              le site
    ├── index.html
    ├── vite.config.js     proxy /api et /uploads → port 3001 en développement
    ├── public/            logo et icônes
    ├── dist/              le site compilé (créé par npm run build)
    └── src/
        ├── config.js      nom, slogan, e-mail, Instagram, logo
        ├── main.js        plan du site + protection des pages admin
        ├── App.vue        cadre commun + styles globaux
        ├── stores/catalogue.js    créations du site public
        ├── utils/         api.js (appels serveur), image.js (réduction photos), contact.js
        ├── components/    EnTete, PiedDePage, PhotoCadre, CarteCreation
        │   └── admin/     AdminCreations, FormulaireCreation, AdminCategories, AdminListeAttente
        └── views/         Accueil, Creations, APropos, ListeAttente, AdminConnexion, Admin
```

## La base de données

Quatre tables, créées automatiquement au démarrage du serveur :

| Table | Contenu |
|---|---|
| `categories` | nom, phrase d'intro, adresse (`/creations/tote-bags`), ordre |
| `creations` | catégorie, nom, description, prix, photo principale, quantité disponible, lien PayPal, visible oui/non, ordre |
| `photos_creations` | toutes les photos de chaque création (8 au plus), dans l'ordre ; la 1re est la photo principale |
| `textes` | les textes modifiables depuis l'admin (page « À propos ») |
| `liste_attente` | e-mail, date d'inscription |
| `interets` | chaque clic sur « Ça m'intéresse » (création, date, empreinte chiffrée de l'adresse IP) |
| `comptes` | e-mail, prénom, empreinte du mot de passe (jamais le mot de passe lui-même) |
| `favoris_comptes` | les créations mises en favori par chaque compte |
| `reinitialisations` | liens « mot de passe oublié » en cours (valables 1 heure) |

## Paiement en ligne (liens PayPal)

Chaque création peut recevoir un **lien de paiement PayPal**. Sur le site, elle affiche alors un bouton **« Payer avec PayPal »** qui ouvre ce lien (la cliente paie par PayPal, ou par carte bancaire via PayPal sans forcément avoir de compte). Sans lien, seul « Ça m'intéresse » apparaît.

Le site ne reçoit aucun avis de PayPal : **c'est PayPal qui vous envoie un e-mail à chaque paiement** (avec l'adresse de livraison si vous l'avez demandée). Après une vente, mettez la **quantité disponible à 0** dans l'admin : la pièce s'affiche « Vendu » et le bouton PayPal disparaît.

### Mise en place
1. **Compte PayPal Business** (gratuit) : paypal.com → créer un compte professionnel, ou passer votre compte personnel en professionnel.
2. **Créer un lien par création** — dans PayPal : *Outils de paiement → Liens et boutons de paiement* (« Pay Links and Buttons ») → *Créer un lien* :
   - nom de l'article et **prix** (le même que sur le site) ;
   - ajoutez les **frais d'envoi** et cochez la demande de l'**adresse de livraison** ;
   - adresse de retour (facultatif) : `https://couture.alwaysdata.net/commande/merci`.
   PayPal donne un lien du type `https://www.paypal.com/ncp/payment/…`.
   *Plus simple mais moins complet :* un lien paypal.me avec le montant, ex. `https://paypal.me/manucreacouture/13` (prix + port) — dans ce cas l'adresse n'est pas demandée : il faudra la demander à la cliente par e-mail.
3. **Coller le lien** dans l'admin : modifier la création → champ « Lien de paiement PayPal » → Enregistrer.

Seuls les liens `https://` vers paypal.com ou paypal.me sont acceptés.

## Comptes et favoris

Menu **« Se connecter »** : connexion, **création de compte** et **mot de passe oublié** (un lien valable une heure arrive par e-mail). Les favoris (♡ sur chaque création) demandent d'être connectée : un clic sur le cœur sans compte mène à la connexion, et la pièce est ajoutée juste après.

**Votre compte (l'atelier)** : c'est l'adresse `ADMIN_EMAIL` (ou, à défaut, `NOTIFICATION_EMAIL`). Pour l'ouvrir la première fois : *Se connecter → Mot de passe oublié* → votre adresse → suivez le lien reçu et choisissez votre mot de passe. Personne ne peut s'inscrire avec cette adresse : ce compte ne s'ouvre que par l'e-mail. Une fois connectée, le bouton « Espace admin » apparaît.

**Accès de secours** : `/admin/connexion` avec le mot de passe `ADMIN_MOT_DE_PASSE` du `.env`, si les e-mails ne partent pas.

Dans l'admin, l'onglet **Comptes** liste les inscrites, et chaque création indique son nombre de ♥.

## « Ça m'intéresse »

À chaque clic sur « Ça m'intéresse », le bouton devient « Merci, c'est noté ! » (aucune messagerie ne s'ouvre, aucun e-mail n'est envoyé). Le clic est compté dans l'onglet **Intérêts** de l'admin, qui classe les créations les plus demandées ; la visiteuse reste anonyme. Le bouton reste ensuite grisé. Chaque adresse IP n'est comptée qu'**une seule fois par création** (l'adresse n'est pas stockée en clair, seulement une empreinte chiffrée) ; « Tout effacer » dans l'onglet Intérêts remet les compteurs à zéro. Les clics faits avec le compte atelier connecté ne sont pas comptés.

Les **photos** ne sont pas dans la base mais dans le dossier `uploads/` : la base ne garde que leur chemin. Elles sont réduites à 1 400 px dans le navigateur avant l'envoi : une photo de téléphone de 5 Mo devient ~300 Ko.

## 1. Réglages (`.env`)

Copiez `www/.env.example` en `www/.env` et remplissez-le : accès MySQL, **mot de passe de l'espace admin** (`ADMIN_MOT_DE_PASSE`) et clé de session (`SESSION_SECRET`). Le fichier contient la commande pour générer la clé.

Le nom, le slogan, l'e-mail de contact et l'Instagram restent dans `boutique/src/config.js`.

## 2. Travailler sur votre ordinateur

La base doit exister dans MySQL (une seule fois, dans MySQL Workbench) :
```sql
CREATE DATABASE boutique_couture CHARACTER SET utf8mb4;
```

Puis, dans le dossier `www` :
```
npm install            # une seule fois
npm run build          # compile le site dans boutique/dist
npm run dev            # développement : http://localhost:5173 (admin : /admin)
npm start              # ou le site compilé, comme en ligne : http://localhost:3001
```

## 3. Mettre en ligne sur alwaysdata (une seule fois)

1. **Créer la base** — admin alwaysdata › *Bases de données › MySQL › Ajouter une base* :
   tapez `boutique` (alwaysdata ajoute le nom du compte devant : la base s'appellera `couture_boutique`), cochez « créer un utilisateur », notez le mot de passe.
2. **Compiler** — `npm run build` dans `www`.
3. **Envoyer les fichiers** dans `/home/couture/www/` (SFTP, FileZilla par ex.), **sans** les dossiers `node_modules`, **sans** votre `.env` local et **sans** `uploads/`. Supprimez d'abord les anciens fichiers du serveur (`public/`, `index.html`, `inscription.php`, `liste-attente.csv`…). Il faut bien envoyer `boutique/dist`.
4. **Créer le `.env` du serveur** — dans `/home/couture/www/.env`, avec les valeurs alwaysdata :
   ```
   DB_HOST=mysql-couture.alwaysdata.net
   DB_PORT=3306
   DB_USER=(l'utilisateur créé à l'étape 1)
   DB_PASSWORD=(son mot de passe)
   DB_NAME=couture_boutique
   ADMIN_MOT_DE_PASSE=(un vrai mot de passe, long)
   SESSION_SECRET=(une longue suite au hasard)
   MAIL_MODE=sendmail
   NOTIFICATION_EMAIL=manou422@icloud.com
   ```
   Les deux dernières lignes activent l'envoi des e-mails « mot de passe oublié », et désignent votre compte (l'atelier).
5. **Installer les dépendances** — *Accès distant › SSH*, puis : `cd ~/www && npm install --omit=dev`
6. **Configurer le site** — *Web › Sites* › votre site :
   - **Type** : Node.js
   - **Commande** : `node --env-file=.env server.js`
   - **Répertoire de travail** : `www`
   - **Version de Node.js** : 22 ou plus
7. Ouvrez **https://couture.alwaysdata.net**, puis **https://couture.alwaysdata.net/admin**.

Au premier démarrage, la base reçoit les créations d'exemple : modifiez-les ou supprimez-les depuis l'admin.

## Mettre à jour le site ensuite

- **Créations, photos, catégories** : depuis `/admin`, rien d'autre à faire.
- **Code ou `config.js`** : `npm run build`, renvoyez `boutique/dist` (et `server.js` s'il a changé), puis redémarrez le site depuis l'admin alwaysdata.
- ⚠ **Ne supprimez jamais `uploads/` ni `.env` sur le serveur** : ce sont vos photos et vos réglages.

## Sauvegarde

Les créations et la liste d'attente sont dans MySQL : alwaysdata sauvegarde les bases chaque jour. Les photos sont dans `/home/couture/www/uploads/` : téléchargez ce dossier de temps en temps par SFTP.
