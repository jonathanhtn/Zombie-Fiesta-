# Zombie Fiesta — develop-v2

Branche expérimentale. La branche main reste la version publique stable.

## V2.0.1 — fondations
- Trois cartes séparées et modèles 3D partagés, sans changement des géométries.
- Rendu arrêté pendant la pause, nettoyage de l'état de partie, perte de focus et pause en arrière-plan.
- Mini-carte à 10 Hz ; navigation corrigée pour coordonnées négatives ; apparition de secours si aucune barricade accessible.

## Tester
Servir ce dossier via un serveur HTTP statique (par exemple `python3 -m http.server 8000`), puis ouvrir `http://localhost:8000/`. Une connexion Internet est requise pour Three.js et les polices existantes. Ne pas modifier le déploiement GitHub Pages de main pour tester cette branche.

Checklist : démarrage des trois cartes, choix de manche/difficulté, tirs et armes murales, passage manche 2/3, ouverture des portes, pause/reprise, changement d'application, mort et nouvelle partie, commandes tactiles. Comparer les FPS sur un vrai iPhone avant d'intégrer à main.
