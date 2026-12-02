# Boussole 2027

Questionnaire adaptatif en 15 questions qui compare vos avis aux positions sourcées des principaux candidats à la présidentielle 2027, seul ou en groupe.

- `index.html` : toute l'application (questions, positions des candidats et sources, score, design).
- `api/group.js` : stockage des profils partagés d'un groupe (Upstash Redis via Vercel).

## Déploiement sur Vercel

1. Sur vercel.com : **Add New → Project**, importer ce dépôt GitHub, garder les réglages par défaut, puis **Deploy**.
2. Dans le projet : onglet **Storage → Create Database → Upstash (Redis)**, offre gratuite, puis relier la base au projet.
3. Onglet **Deployments** : relancer le dernier déploiement (**Redeploy**) pour qu'il prenne en compte la base.

## Mise à jour

Les positions des candidats sont dans `index.html` (tableaux `C` et `T`, constante `UPDATED`). Une tâche planifiée les revérifie chaque mois et pousse la mise à jour ; Vercel redéploie automatiquement.
