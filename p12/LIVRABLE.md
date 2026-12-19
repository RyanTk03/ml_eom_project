# P12 | Plateforme ML multi-projets avec gouvernance

## Architecture

| Élément | Rôle |
|---|---|
| Portail ModelForge | Création et inventaire de dépôts/projets. La génération depuis un modèle GitHub est activable par l'opérateur. |
| Modèle de projet commun | Même structure source/tests, pipeline DVC, service FastAPI, règles qualité et Dockerfile. Deux projets de démonstration sont exportables séparément. |
| CI partagée | Déclenchée depuis chacun des deux dépôts. Installe les dépendances, exécute le pipeline et les tests, applique la politique qualité, conserve les résultats agrégés. |
| MLflow | Suivi des paramètres et scores d'entraînement par projet. |
| Prometheus et Grafana | Supervision opérationnelle des deux services : disponibilité, volume de prédictions, erreurs et latence d'inférence. |
| Gouvernance | Rapport CI non modifiable par un simple seuil projet inférieur au minimum. Revue humaine avant fusion/promotion, paramétrée dans GitHub. |

La démo historique dans `D:\ModelForge-Monitoring-Demo` a validé un seul service. Elle reste intacte. Le nouveau dossier P12 ajoute le parcours à deux services. La disponibilité et la latence d'une API ne prouvent pas la qualité statistique du modèle : consulter MLflow et les rapports CI séparément.

## Présentation : cinq étapes

1. Créer ou ouvrir deux dépôts issus du même modèle. Montrer leurs fichiers DVC, leur configuration et l'appel au même workflow réutilisable.
2. Ouvrir une PR de démonstration sur l'un des deux projets. Demander un seuil volontairement inaccessible pour ce modèle dans la configuration du projet. Montrer le résultat de validation échoué et la règle GitHub qui doit empêcher la fusion.
3. Corriger cette PR selon la politique qualité prédéfinie, sans abaisser le plancher de la plateforme ni sélectionner un seuil sur le jeu test. Montrer le contrôle réussi et la décision du reviewer.
4. Ouvrir MLflow : montrer une exécution par projet, son commit ou identité de données disponible, et ses métriques sur le jeu de test. Montrer également le DAG DVC et les versions de données/configuration.
5. Envoyer des prédictions de démo aux deux API; montrer les deux labels projet et l'augmentation des compteurs dans Grafana. Garder les services de démonstration en accès local.

## Mise en service du portail

- Sans variables de modèle, le comportement historique de création d'un dépôt simple est préservé.
- Préparer le dépôt de projet standard sans données clients, artefacts locaux, jetons ni caches. Activer **Template repository** dans GitHub.
- La création est désactivée par défaut. Définir `P12_PROVISIONER_IDS` (identifiants utilisateurs ModelForge autorisés) et, si nécessaire, `P12_GITHUB_ORGS` (organisations GitHub autorisées). Laisser `P12_ALLOW_PUBLIC_REPOS=false` sauf décision explicite du mainteneur.
- Renseigner ensemble `GITHUB_TEMPLATE_OWNER` et `GITHUB_TEMPLATE_REPO` dans l'environnement opérationnel du service projets (ou dans le fichier d'environnement Compose, non versionné). Utiliser un compte/service GitHub à privilèges minimaux et des organisations explicitement autorisées. Ne pas exposer cette démonstration comme service de production.
- GitHub génère un nouveau dépôt à partir de la branche par défaut du modèle. La source du workflow partagé, elle, doit être épinglée au SHA du commit revu dans chaque dépôt appelant.
- Vérifier dans un dépôt de test que les fichiers, la visibilité et le propriétaire sont corrects avant de l'annoncer comme intégré. Les tests locaux n'ont émis aucune requête de création de dépôt.

Référence : [GitHub REST, création à partir d'un dépôt modèle](https://docs.github.com/en/rest/repos/repos#create-a-repository-using-a-template).

## Consultation des dépôts depuis le portail

Pour un projet `ready` dont l'utilisateur authentifié est le créateur enregistré,
la page de détail consulte `GET /api/projects/me/:id` (`:id` = identifiant numérique
GitHub). Le service vérifie l'appartenance du projet en base et confirme l'identité
du dépôt sur GitHub avant de charger ses branches et PR ouvertes. Les données
renvoyées sont limitées aux champs utiles. Les liens de revue ouvrent GitHub :
le portail ne réalise ni approbation, ni fusion et ne transmet pas son jeton.

La vue présente la branche par défaut, les étoiles, forks, branches et PR ouvertes.
Au plus 100 branches et 100 PR sont chargées par requête ; les totaux sont signalés
avec un « + » si une page suivante existe. L'indicateur de protection est celui
fourni par GitHub, et ne signifie pas que toutes les règles qualité sont valides.
Les projets non prêts n'ouvrent pas la page de détail. Les dépôts de démonstration
créés hors du portail ne sont pas importés automatiquement.

Valider sur deux projets créés via l'application : consulter les branches et PR,
ouvrir un lien de revue, puis vérifier qu'un autre compte ModelForge n'accède
pas au projet via son identifiant GitHub. La configuration et la revue des
règles de gouvernance restent distinctes de cette vue en lecture seule.
