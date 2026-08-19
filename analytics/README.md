# ManaScope analytics

- `ingest_scryfall.py` télécharge les fichiers bulk Oracle et rulings dans `work/data/scryfall`, calcule leurs SHA-256 et produit un manifeste de fraîcheur.
- `import_rules.py` transforme un fichier TXT officiel fourni localement en clauses numérotées, versionnées et hachées. Le produit ne republie pas le document complet.

Ces tâches sont hors du chemin de réponse web. Elles peuvent être exécutées quotidiennement par un worker ou une tâche planifiée sans ralentir les utilisateurs.
