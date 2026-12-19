# Boussole 2027 — règles pour toute mise à jour du contenu

## Sources des positions des candidats
- **Source principale : le programme officiel du candidat**, sur son site ou celui de son parti
  (ex. Villepin : https://lafrancehumaniste.fr/programme/reussir-a-nouveau/, découpé en `chapitre-N.html`).
  Pour chaque question, chercher d'abord la position dans ce programme et citer de préférence la page exacte (chapitre, mesure).
- Sources secondaires (Poligraph, Votons 2027, presse) : seulement pour compléter ce que le programme ne dit pas,
  ou quand le candidat n'a pas encore publié de programme. Le préciser dans le résumé si utile.
- **Sans source, pas de position.** Si le programme est muet sur un sujet, laisser la case vide plutôt que déduire.
- Même effort de recherche pour chaque candidat (neutralité). Reformuler les sources, ne jamais les copier.

## Données (index.html)
- Chaque question : `{id, s, text, o[5], p:{candidat:[valeur, résumé, URL]}}`, valeurs de `o[0]`=+2 à `o[4]`=−2 ; `o[2]` peut être `null`.
- Ne pas réordonner `o` : l'ordre affiché est mélangé pour chaque personne, mais les réponses enregistrées pointent vers les indices.
- Ne pas toucher à `api/` ni au code de chiffrement des groupes.
