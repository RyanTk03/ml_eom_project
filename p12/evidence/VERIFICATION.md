# P12 — Vérification du 19 décembre 2026

| Contrôle | Résultat |
|---|---|
| Deux exports du même modèle | PASS : deux projets autonomes, identifiants et jeux de données distincts; un même SHA de workflow peut être injecté dans les deux exports. |
| Pipeline DVC | PASS : `dvc init --no-scm`, `dvc repro` (quatre étapes) puis `dvc status` à jour pour chaque export; verrou et métriques archivés ici. Aucun stockage DVC distant n'a été requis. |
| Deux services d'inférence | PASS : un test pytest par projet, contrôles HTTP succès/entrée invalide et exposition des télémétries; deux services Uvicorn interrogés sur loopback lors du test d'intégration. |
| Supervision | PASS : Prometheus 3.4.1 a lu les deux séries; Grafana 12.0.1 a servi le tableau de bord à trois panneaux et interrogé les deux séries via son datasource. |
| Suivi MLflow | PASS : MLflow 2.22.0 et SQLite sur loopback; deux expériences distinctes avec run terminé, métriques et artefact JSON agrégé. |
| Gouvernance / CI | PASS : 8 tests locaux de la politique embarquée, dont un seuil durci qui bloque et un seuil trop permissif qui ne contourne pas le minimum; les deux workflows hébergeurs passent actionlint 1.7.7. |
| Portail | PASS : 4 tests unitaires sans appels GitHub (construction de requête, validation de formulaire, refus par défaut, permissions de destination). Compilation TypeScript du service projets réussie. |
| Docker | Validation de configuration Compose réussie. Les services ont été démarrés en processus Linux sur loopback, avec les versions et les configurations de supervision du projet et des adresses adaptées hors Docker. Aucun lancement Docker Desktop n'est attesté ici. |
| CI/CD distant et approbation | Non exécutés : les deux dépôts GitHub de démo, la protection de branche et l'environnement avec relecteur doivent être activés par l'équipe. Aucun push, vraie PR de démonstration, création GitHub depuis le portail ni déploiement de production exécuté. |

## Scores du test local

| Projet | Accuracy | F1 | ROC-AUC |
|---|---:|---:|---:|
| demo-a, Wisconsin Breast Cancer | 0,9860 | 0,9889 | 0,9977 |
| demo-b, Digits pair/impair | 0,9244 | 0,9238 | 0,9763 |

Ce sont des jeux pédagogiques différents, non un classement inter-modèles ni un usage clinique. Le p95 dans les JSON mesure l'appel CPU au modèle, pas le temps HTTP. Le test d'intégration a exécuté `monitoring/smoke.py` et obtenu : `PASS: both model APIs, Prometheus, Grafana datasource and dashboard, and two MLflow experiments.`

Deux incompatibilités de dépendances ont été reproduites et corrigées : DVC avec la version récente de pathspec, et MLflow avec la version récente de SQLAlchemy. Les versions compatibles sont déclarées dans les fichiers de dépendances. Aucun jeu de données brut ni fichier modèle n'est archivé ici.
