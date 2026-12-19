# P12 | Démo locale sur deux projets

Les deux projets sont des dépôts exportables issus **du même modèle**
(`template/`) et utilisent des jeux de données différents inclus dans scikit-learn :
`demo-a`, Wisconsin Diagnostic Breast Cancer ; `demo-b`, chiffres pairs contre
impairs dans Digits. Démonstration technique seulement, pas une validation clinique.

## PowerShell (Python 3.11 et Docker Desktop)

Dans ce dossier, avec Docker Desktop démarré :
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Start-P12Demo.ps1
```
Ce script contrôle le démarrage, ajoute les deux exécutions dans MLflow et lance
les vérifications. Relancer avec `-VerifyOnly` pour vérifier une pile existante
sans reconstruire ou enregistrer de nouveaux runs.

Équivalent manuel :
```powershell
python export_projects.py
docker compose config --quiet
docker compose up -d --build
docker compose logs --tail 25 mlflow
# Attendre que http://localhost:15000 soit disponible.
docker compose run --rm --build track-a
docker compose run --rm --build track-b
python monitoring/smoke.py
```

- [Grafana](http://localhost:13001/d/p12-two-projects) : disponibilité, prédictions,
  latence locale par projet. Le test envoie une prédiction de démonstration par projet.
- [Prometheus](http://localhost:19091/targets) : deux cibles, intitulées demo-a et demo-b.
- [MLflow](http://localhost:15000) : deux expériences, paramètres et métriques de
  test, empreinte du fichier de données et rapport JSON. Chaque commande de suivi
  ajoute un run ; elle ne rejoue pas la validation GitHub et ne déclenche aucun déploiement.

Les ports sont locaux. Ce Compose sans authentification applicative n’est pas
destiné au LAN ni à la production. Il n’écrase pas l’ancien demo-a et utilise des
ports différents. `docker compose down` arrête uniquement cette pile, en conservant
les données MLflow et Prometheus. Les modèles sont entraînés pendant la construction
des images, et les conteneurs de suivi réutilisent la même recette et graine.
Les latences d'évaluation CPU sont indicatives, pas des garanties de production.

Les dépôts exportés sont autonomes : chaque dépôt peut être initialisé avec Git/DVC,
recevoir le même workflow CI de l'équipe, et être versionné séparément.
Les dossiers générés et leurs caches ne sont pas destinés au dépôt de la plateforme.

Pour générer les deux dépôts avec le même workflow épinglé après sa publication :

```powershell
python export_projects.py .\depots --platform-repo RyanTk03/ml_eom_project --workflow-sha SHA_COMPLET_DU_COMMIT_VALIDE
```

Remplacer `SHA_COMPLET_DU_COMMIT_VALIDE` par le SHA Git de 40 caractères du commit contenant les workflows, pas celui du dépôt de base. L'export échoue si la destination existe déjà. Les opérations de création des deux dépôts et d'activation des protections GitHub restent sous le contrôle de l'équipe.
