# BENIN DATA INSIGHTS

Tableau de bord web pédagogique pour explorer les prix de produits alimentaires sur différents marchés du Bénin.

## Lancer le site
- Ouvre `index.html` dans un navigateur (pour un fonctionnement optimal, utilise un petit serveur local).
- Avec VS Code, tu peux utiliser l'extension Live Server.
- Le site utilise Chart.js via CDN : une connexion Internet est nécessaire pour afficher les graphiques.

## Déployer sur GitHub Pages
1. Crée un dépôt GitHub, par exemple `benin-data-insights`.
2. Décompresse ce dossier sur ton ordinateur.
3. Dans le dépôt, clique sur **Add file > Upload files**.
4. Envoie `index.html` ainsi que les dossiers `css`, `js` et `data` (en conservant leur structure).
5. Clique sur **Commit changes**.
6. Va dans **Settings > Pages**.
7. Dans **Build and deployment**, choisis **Deploy from a branch**.
8. Sélectionne la branche `main`, le dossier `/ (root)`, puis **Save**.
9. Attends le déploiement : GitHub affichera l'adresse du site dans Settings > Pages.

## Format CSV attendu
Les colonnes obligatoires sont :
`date,produit,marche,prix_fcfa`

Exemple :
`2026-01-15,Riz (kg),Dantokpa - Cotonou,650`

Le séparateur virgule ou point-virgule est accepté. Le site accepte les fichiers CSV UTF-8.

## Important : données de démonstration
Le fichier `data/prix_demo.csv` contient des valeurs fictives créées pour tester le tableau de bord. Elles ne représentent pas les prix réellement observés au Bénin. Remplace-les par des relevés fiables avant toute analyse ou publication de conclusions.

## À propos de la prévision
Le module de prévision applique une régression linéaire simple aux moyennes mensuelles. Il s'agit d'une démonstration pédagogique : elle ne tient pas compte de la saisonnalité, de l'inflation, des ruptures d'approvisionnement ou d'autres variables explicatives. Les projections ne constituent pas des prévisions officielles.
