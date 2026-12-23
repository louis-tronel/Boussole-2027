# Boussole 2027 — règles pour toute mise à jour du contenu

## Sources des positions des candidats
- **Source principale : le programme officiel du candidat**, sur son site ou celui de son parti
  (ex. Villepin : https://lafrancehumaniste.fr/programme/reussir-a-nouveau/, découpé en `chapitre-N.html`).
  Pour chaque question, chercher d'abord la position dans ce programme et citer de préférence la page exacte (chapitre, mesure).
- Programmes officiels à lire **en entier** (toutes les pages de thème ou de chapitre) :
  Attal https://attalpresident.fr/programme (pages `/thematiques/...`) ; Philippe https://www.edouardphilippe.fr/programme ;
  Mélenchon https://melenchon2027.fr/programme/livre/ (6 parties, chapitres) ; Villepin (ci-dessus) ;
  Retailleau https://www.avecretailleau.fr/projet ; Lisnard https://www.unenouvelleenergie.fr/notre-programme/ ;
  Glucksmann : PDF officiel des 42 chantiers (15 oct. 2026, constante GLU) ; suivre aussi https://glucks2027.fr ; Le Pen https://rassemblementnational.fr/22-mesures (vérifier la date : semble être le programme de 2022).
- État au 22/12/2026. Programme officiel lu : Philippe, Glucksmann (PDF complet), Lisnard (pages du site), Retailleau (thèmes publiés), Attal (page générale),
  Villepin (cases vides). Mélenchon : 15 chapitres sur 23, reste « Une économie… » chap. 3 et « Le goût du futur » chap. 2 à 7
  (à vérifier là : école, recherche, IA, médecins, cannabis, loyers, droit du sol, recrutements). Le Pen : aucun programme 2027 trouvé sur le site du RN.
- Sources secondaires (Poligraph, Votons 2027, presse) : seulement pour compléter ce que le programme ne dit pas,
  ou quand le candidat n'a pas encore publié de programme. Le préciser dans le résumé si utile.
- **Sans source, pas de position.** Si le programme est muet sur un sujet, laisser la case vide plutôt que déduire.
- Même effort de recherche pour chaque candidat (neutralité). Reformuler les sources, ne jamais les copier.

## Données (index.html)
- Chaque question : `{id, s, text, o[5], p:{candidat:[valeur, résumé, URL]}}`, valeurs de `o[0]`=+2 à `o[4]`=−2 ; `o[2]` peut être `null`.
- Ne pas réordonner `o` : l'ordre affiché est mélangé pour chaque personne, mais les réponses enregistrées pointent vers les indices.
- Ne pas toucher à `api/` ni au code de chiffrement des groupes.

## Sondages (objet POLLS, graphique de l'accueil)
- Source : moyenne de votons-2027.fr/sondages (10 premiers, évolution sur un mois = colonne « Évolution »).
- **Uniquement des instituts français reconnus, soumis au contrôle de la Commission des sondages** (Ifop, Ipsos BVA, Elabe, Odoxa, OpinionWay, Toluna Harris Interactive, Cluster17, YouGov France, Viavoice, CSA, Verian…).
  Si la moyenne intègre un sondage d'un institut inconnu, étranger, militant, d'une consultation en ligne ou d'un sondage sans notice
  à la Commission des sondages, recalculer la moyenne sans lui (sondages des 45 derniers jours, pondérés par la taille d'échantillon)
  ou, à défaut, ne pas mettre à jour et le signaler.
- Garde-fous : ne pas publier si un candidat bouge de plus de 5 points en un jour sans sondage nouveau qui l'explique.

## Ergonomie et découvrabilité (consigne de Louis)
- Toute nouvelle fonctionnalité doit être facile à trouver : accessible depuis l'accueil et/ou les raccourcis de la page de résultats,
  signalée (pastille « Nouveau » pendant ~2 semaines via `isNew("AAAA-MM-JJ")`), et testée sur mobile (390 px) en clair et en sombre.
- Toujours un moyen évident de revenir en arrière (lien « ← Accueil », bouton retour) ; pas de section cachée en bas de page sans raccourci.

## À compléter
- Questions ajoutées le 23/12/2026 (parcours commun porté à 25) : `secu`, `univ`, `agri`, `climat`. Il manque leur encadré EXP (faits et analyses sourcés).
- Positions à confirmer dans les programmes officiels : Attal, Philippe et Le Pen sur `agri` et `secu`, Mélenchon et Villepin sur les quatre. Cases vides : `secu` Glucksmann, Lisnard ; `univ` Lisnard (sources contradictoires), Villepin ; `agri` Villepin ; `climat` Retailleau.
- Logement : question `constr` ajoutée le 23/12/2026 dans le parcours commun ; `defeu` est passée en départage. Confirmer dans les programmes officiels : Villepin, Lisnard, Le Pen, Mélenchon.
