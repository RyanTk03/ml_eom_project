# Projet ML standardisé P12
`params.yaml` identifie le projet et le corpus de démonstration. Les deux jeux
de données publics sont inclus dans scikit-learn et ne sont pas des données
d'entreprise. `demo-b` regroupe les chiffres pairs contre les impairs.
Après installation de `requirements-dev.txt` dans un environnement Python 3.11 :
`git init`, puis `dvc init` dans un dépôt neuf, `dvc repro`, `python -m pytest -q`.
Conserver le verrou DVC et ne pas publier le cache ni les modèles locaux.
`quality.yaml` contient les seuils du projet ; voir la politique de la plateforme.
