# Carte modèle P12

Démonstration pédagogique de classification binaire. Aucun usage clinique, décision automatisée réelle ou prédiction commerciale. L'identifiant et le jeu de données sont fixés par `params.yaml` : Wisconsin Diagnostic Breast Cancer (classe positive 1, bénin dans scikit-learn) ou Digits (classe positive 1, chiffre pair). Jeux fournis par scikit-learn. Les résultats des deux jeux sont présentés séparément.

Pipeline : partition stratifiée seed 42, 25 % de test, standardisation apprise seulement sur train, régression logistique. Le F1 est calculé pour la classe positive 1; accuracy et AUC complètent le F1. Le p95 dans le rapport mesure l'appel local au modèle, pas le temps HTTP. Le dashboard mesure séparément les appels à l'API.

Gouvernance : le propriétaire du projet et son relecteur doivent vérifier le lot d'évaluation, les seuils, le code et la version DVC avant promotion. Les seuils pédagogiques communs ne constituent pas des critères de mise en production. Ne pas copier de données privées ni de fichiers de modèle téléchargés dans ce dépôt.
