# P12 — Gouvernance, CI et approbation

| Rôle | Responsabilité |
|---|---|
| Membre projet | Déclare le modèle, les données, les paramètres et les seuils avant entraînement ; ouvre la PR. |
| Relecteur | Vérifie la carte modèle, le lot d'évaluation, le verrou DVC, les tests, les résultats et le respect des seuils. |
| Mainteneur plateforme | Maintient le workflow épinglé, les minima, la protection de `main` et la liste d'approbateurs. |
| Responsable de publication | Autorise la promotion de la révision validée ; ne valide pas son propre changement. |

## Activation GitHub (dans chacun des deux dépôts distincts)

1. Faire relire les deux workflows partagés dans le dépôt de la plateforme. Après fusion, récupérer le SHA **complet**, et non une branche mutable.
2. Copier `project-caller.yml` et `project-promotion.yml` de ce dossier vers `.github/workflows/` dans **chacun** des deux dépôts. Remplacer chaque `REPLACE_WITH_PLATFORM_FULL_COMMIT_SHA` par le même SHA. Si le dépôt plateforme est privé, autoriser explicitement son partage Actions aux dépôts appelants.
3. Sur `main`, imposer une PR, au moins un relecteur et le contrôle **P12 quality gate** (sélectionner le nom réellement affiché après le premier passage). Désactiver les contournements non nécessaires et protéger les workflows, les seuils, le jeu d'évaluation et le template avec les propriétaires. Annuler les approbations obsolètes en cas de nouveau push.
4. Créer **avant** le premier lancement l'environnement GitHub `production` avec relecteur obligatoire, branche `main` seulement et auto-approbation interdite. Sans cette configuration, GitHub peut créer un environnement non protégé : ne pas considérer un tel lancement comme une approbation. Si le plan GitHub ne propose pas les relecteurs d'environnement, ne pas activer la promotion : garder la PR protégée comme seule preuve et documenter la limite.
5. Lancer une PR dans chaque dépôt. CI exécute le pipeline DVC, les tests, la validation des métriques et le build Docker. Le résumé de la PR est en lecture seule ; CML publie le résumé du commit approuvé sur `main`. Aucune action sur `pull_request_target`, pas de secrets ou de write-token dans les jobs qui exécutent du code de PR. Le job CML séparé ne prend aucun checkout.
6. Après fusion autorisée, lancer **P12 approved promotion** sur `main`. Le job vérifie la révision puis attend le relecteur ; après approbation il enregistre le SHA. Ce flux démontre une décision de promotion et ne publie pas un conteneur en production.

## Critères communs

`reports/metrics.json` contient au minimum accuracy et F1 numériques finis entre 0 et 1. Chaque seuil effectif vaut le maximum entre le minimum plateforme (0,70 pour chacun) et le seuil du projet si renseigné dans `quality.yaml`. Les valeurs incorrectes ou métriques manquantes échouent ; un projet ne peut pas baisser le plancher. Le seuil de F1 doit correspondre à une définition documentée dans la carte modèle. La protection GitHub et la revue restent nécessaires : la CI seule ne prouve ni l'intégrité du jeu de test ni la pertinence d'un seuil pour la production.

## Preuves à capturer

- Deux URL d'exécution avec la même référence SHA du workflow.
- PR de démonstration avec seuil projet volontairement supérieur au score : contrôle rouge ; nouvelle PR/correction revue avec seuil défini et justifié : contrôle vert. Ne pas modifier un seuil de production uniquement pour passer.
- Résumé CML sur un commit de `main`, puis écran de promotion en attente et trace d'approbation par un tiers.
- Captures MLflow/Grafana montrant les deux projets ; conserver séparément les scores d'évaluation et la télémétrie de service.

Références : [workflows réutilisables](https://docs.github.com/actions/sharing-automations/reusing-workflows), [environnements protégés](https://docs.github.com/actions/reference/deployments-and-environments), [CML](https://cml.dev/doc/start/github). Les contrôles GitHub distants ne sont pas déclarés exécutés par cette livraison locale.
