# Atelier Logique · Camille

Petite PWA éducative pour apprendre à vérifier un raisonnement (style *Logic Theorist*, 1956), pas à partir d’une conclusion toute faite.

## Outils

1. **Validité d’argument** — prémisses + conclusion, contre-exemple pas à pas, formes classiques avec une phrase simple.
2. **Table de vérité** — tautologie / contradiction / contingente. Mode « Montre-moi » ou « Je la remplis ».
3. **Analyser une affirmation** — checklist de logicien (hors ligne, réponses sauvées par affirmation).
4. **Phrase → formule** — une phrase en français devient une formule, avec les lettres expliquées.
5. **Leçons** — cinq mini-leçons (une idée à la fois), puis « Essaie dans l’outil ».
6. **Cahier** — dix petits exercices, progression sauvée sur le téléphone.

## Lancer en local

```bash
npx --yes serve -l 4177 .
```

## Tests

```bash
npm test
npm run test:ui
```

Version actuelle : ll-v5 (?v= de index.html ; cache du service worker logic-lab-v5).

## Live

https://passcool17.github.io/logic-lab-camille/

## Liens entre les 3 applis de Camille (ll-v4)

Les 3 applis (Atelier Logique, L’atelier des preuves, Logic Theorist · Camille) se répondent par 15 liens vérifiés, décrits dans `liens.json` (même fichier dans les 3 dépôts) :

- chaque lien porte une étiquette (fait historique établi, même contenu logique ou rapprochement pédagogique) et sa source ;
- un lien s’ouvre dans un tiroir du bas (glisser vers le bas pour fermer) avec la raison, la source et « Ouvrir dans … » ;
- liens profonds `#/<vue>/<élément>` avec `?de=&retour=` : une puce « ← Retour à … » reste visible à l’arrivée ;
- pied de page commun « Les 3 applis de Camille » ;
- `liens.json`, `js/liens.js` et `liens.css` sont dans le cache du service worker (hors ligne, aucune requête externe).

Tests : `node tests/liens.mjs` (tous les liens dans les deux sens, puce retour, sauvegarde intacte, glisser, clair/sombre) , `node tests/offline.mjs` (hors ligne) et `node tests/retour.mjs` (pastille de retour qui ne cache aucun contrôle, PL5 seulement après la preuve). Ils utilisent `playwright-core` et `/usr/bin/google-chrome`, avec un serveur statique sur le dossier parent des 3 dépôts (racine `http://127.0.0.1:38791/` par défaut, ou en argument : `node tests/liens.mjs https://passcool17.github.io/`).

Le bloc « Pour t’entraîner » est remplacé par ce pied de page commun. Un lien vers une leçon compte comme une leçon ouverte (même effet qu’un toucher).

### Correctifs QA du 14 déc. 2026 (ll-v5)

- La pastille « ← Retour à … » est maintenant dans une bande collée sous la barre du haut, dans le flux de la page : elle pousse le contenu et ne se pose plus sur un bouton (vérifié en portrait 412x915 et en paysage 915x412, avec elementFromPoint sur tous les contrôles, par tests/retour.mjs). L’élément visé arrive juste sous la bande.
