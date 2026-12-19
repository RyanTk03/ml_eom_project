# ModelForge — P12

ModelForge est un portail de projets ML. L'extension **P12** fournit un modèle de projet réutilisable, un contrôle commun de qualité et une démonstration Docker sur deux projets avec MLflow, Prometheus et Grafana.

- [Livrable P12 et déroulé de soutenance](p12/LIVRABLE.md)
- [Démo locale sur deux projets (PowerShell)](p12/runtime/README.md)
- [Gouvernance, modèles de workflows et configuration GitHub](p12/ci/GOUVERNANCE.md)

Les fichiers `docker-compose*.yml` à la racine restent destinés au portail. Le Compose indépendant dans `p12/runtime` sert la démonstration ML sans toucher à l'ancienne pile. Les politiques GitHub et la promotion humaine doivent être configurées avant la présentation; un fichier workflow seul n'en est pas la preuve.
