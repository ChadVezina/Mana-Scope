# ManaScope

Copilote stratégique bilingue et indépendant pour Magic: The Gathering. Cette première version réunit un chat sourcé, un importeur de decklists, une analyse déterministe et un atelier de deck responsive.

## Fonctionnalités livrées

- Context Pack v0.1.0 avec hiérarchie de confiance et politique de preuve.
- Import `quantité + nom`, sections Commander/mainboard/sideboard et normalisation des exports courants.
- Résolution des cartes par catalogue local puis endpoint collection de Scryfall.
- Validation Commander/Standard, singleton, légalité Oracle et cartes non résolues.
- Courbe de mana, valeur de mana moyenne, rôles, problèmes, recommandations et probabilité hypergéométrique.
- Chat SSE utilisant `gpt-5.6-terra` ou `gpt-5.6-sol` avec repli déterministe hors ligne.
- Base D1 pour decks, révisions, retours et télémétrie, avec migration Drizzle.
- 100 cas d’évaluation bilingues et tests unitaires du moteur.
- Pipelines Python pour les fichiers bulk Scryfall et les snapshots locaux des règles.

## Démarrage local

1. Copier `.env.example` vers `.env.local`.
2. Définir `OPENAI_API_KEY` pour activer les réponses IA. Sans clé, le repli local reste fonctionnel.
3. Lancer `npm run dev`.
4. Ouvrir `http://localhost:3000`.

## Validation

- `npm run test:unit` vérifie le moteur et le corpus d’évaluation.
- `npm run build` vérifie la compilation de production.
- `npm test` exécute les tests unitaires, la compilation et le rendu serveur.
- `npm run db:generate` régénère une migration après modification du schéma.

## Données

`python analytics/ingest_scryfall.py` télécharge les fichiers bulk Oracle et rulings dans `work/data`. `python analytics/import_rules.py <fichier.txt> --effective-date YYYY-MM-DD` découpe un snapshot officiel fourni localement en clauses numérotées. Les dossiers de travail ne sont pas versionnés.

## Statut et limites

ManaScope est un contenu de fan non officiel, non approuvé par Wizards of the Coast. Les recommandations stratégiques sont accompagnées d’un niveau de confiance et ne remplacent pas une décision d’arbitre lors d’un tournoi. L’authentification publique et les partenariats de données sont préparés dans l’architecture mais nécessitent les comptes de production correspondants.
