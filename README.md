# Zombie Fiesta — develop-v2

Branche expérimentale. La branche main reste la version publique stable.

## V3.0.5 — énigme payante, armement et corrections visuelles
- Studio Alpha : dossier Tesla dans les archives, quatre consoles (caméra, son, projection, montage), 500 points par tentative, ordre aléatoire et réinitialisation en cas d'erreur. Récompense unique, sans bonus de points ; choix de la prendre plus tard conservé.
- Disjoncteurs jaunes à levier et voyants d'état ; stations de piège rouges à bouton rond et étiquette spécifique.
- Munitions : tir bloqué sans cartouche ni réserve sur les quatre cartes ; clic à vide, rechargement réel et changement automatique seulement vers une arme utilisable.
- Amélioration à 3000 points chacun des deux niveaux, avec recharge et finition bronze puis cyan métallique des GLB ; profils de dégâts/capacité existants conservés.
- Appuis de barricade reconstruits avec une seule surface supérieure d'appui, sans faces coplanaires exposées. Contrôle du rendu sur iPhone encore nécessaire.

## V3.0.4 — passage indépendant des coulisses nord
- Couloir et salle de pause déplacés au nord, longeant l'arrière de la billetterie sans y communiquer : accès entre Western et Station Zéro uniquement, avec deux portes de 750 points.
- Ancien passage sud retiré, liaison cour/cimetière rétablie. Éclairage et fléchage déplacés ; mobilier et ambiance café conservés.
- Origine nord étendue dans la géométrie, les collisions, la mini-carte, les portes et le champ de navigation. Les autres mécaniques de la V3.0.3 sont conservées.

## V3.0.3 — exploration, protection et navigation
- Fiche d'indices en billetterie, trois consoles réparties entre western, science-fiction et montage ; ordre aléatoire et récompense Tesla dans les archives, sans prise obligatoire.
- Établi : collecter cinq composants métalliques et de bricolage identifiables pour fabriquer un gilet de 100 points. Il absorbe 60 % des dégâts de mêlée tant qu'il reste de l'armure ; réparation à 750 points. Plus de Tesla à l'établi.
- Canon Tesla GLB original avec chambre vitrée, prise en main FPS, projectile plasma et recharge du condensateur.
- Barricades : texture de façade continue, plinthes raccordées et volumes arrière occultants conservés.
- Navigation Studio : champ partagé au quart de mètre, obstacles orientés selon leur forme (caravanes), recherche de dégagement, et secours exceptionnel hors de vue après 12 s de blocage. Ni suppression de zombie, ni modification des dégâts ou récompenses.
- Tests automatiques de progression, protection et navigation ; contrôle visuel et mesure FPS sur iPhone encore à faire.

## V3.0.2 — boucle des studios et salle de pause
- Nouveau couloir couvert entre le western et la science-fiction, passant par une salle de pause café au sud de la cour des caméras. On peut revenir par les accès existants et réaliser une boucle sans demi-tour.
- Deux portes de 750 points préservent la progression. La salle de pause reste une zone de jeu normale, accessible aux zombies ; aucune nouvelle protection ou mécanique d'économie.
- Sol en damier, comptoir, machine à café, tasses, banquette, table, lumières et fléchage. Mobilier hors de l'axe de circulation et intégré aux collisions.
- La mini-carte distingue les couloirs et la salle de pause. Un point de barricade de la cour est déplacé pour libérer le nouveau chemin. Toutes les interactions existantes sont conservées.

## V3.0.1 — fenêtres et énigme des archives
- Prix des portes sur deux faces orientées vers le joueur, sans texte miroir.
- Coulisses des 15 barricades entièrement fermées (jambages, plafond et fond). Les zombies approchent dans une alcôve après une apparition légèrement rapprochée. Les tirs passent à travers les planches dans l’ouverture, même quand les barricades sont intactes ; les murs, les portes et les décors bloquent toujours.
- Archives : lire la fiche de montage, activer les trois consoles dans l’ordre tiré au sort à chaque partie. Une erreur réinitialise la séquence. La fiche et la progression survivent au retour sur le plateau (30 s par visite).
- Fouiller le coffre déverrouillé révèle le Tesla sans l’équiper. Prendre l’arme ou la conserver pour plus tard ; coffre et récompense uniques, bonus de 500 points uniquement à la prise. Établi Tesla existant inchangé.

## V3.0.0 — Studio Alpha (première version jouable)
- Nouvelle carte originale par défaut : entrée ovale, western, station sci-fi, cour des caméras, cimetière et salle de montage, archives secrètes. Le manoir est retiré du menu mais conservé dans les sources. Fête foraine et carnaval toujours disponibles.
- Architecture et matériaux procéduraux (relief, normales, rugosité, bois, pierre, métal, tapis usé), décors thématiques et enseignes, éclairages colorés, rails, caravanes, soucoupe, fond vert déchiré et accessoires de cinéma. Décors statiques regroupés par matériau et secteur, collisions communes à la navigation.
- 15 barricades, 5 atouts, 5 portes payantes (dont un raccourci western/cimetière ajouté à 750 points), 3 interrupteurs dont le troisième au cimetière, 3 pièges thématiques, coffre, établi et amélioration des armes.
- Salle de montage surélevée accessible par rampe, passerelle western décorative. Archives isolées accessibles par trappe, séjour limité à 30 s, retour manuel ou automatique, Tesla + 500 points une fois par partie. Terminal narratif non interactif.
- Armes et personnages GLB existants conservés, pause entre manches de 60 s, modes mobiles conservés. Comparaison réelle de la fluidité et de la qualité graphique sur iPhone encore nécessaire.

## V2.3.3 — livreur de pizza V2
- Nouveau GLB haute définition par défaut, textures 2048 × 2048, carte de normales et carte ORM (occlusion, rugosité, métal).
- Comparaison directe : `?pizza=v1` (original), `?pizza=hd` (V2), `?pizza=lod1` (1024), `?pizza=lod2` (512). Le choix reste actif lors des changements de carte.
- Un seul niveau de détail chargé par session ; ancien GLB en secours si le chargement V2 échoue. Budget de squelettes inchangé ; animations Idle, Skate, Hit, Attack avec contrôleur existant.
- Aucun changement des statistiques, collisions, armes, boss, cartes ou animations de mort.

## V2.3.2 — lisibilité et fluidité
- HUD boss compact, barre de 4 px et avertissement visible seulement pendant le coup.
- Recherche locale fine et bornée autour du mobilier, récupération en cas de piétinement, trajectoire de dégagement conservée quand le joueur change de case. Même contrôle de collision pour la trajectoire et le mouvement effectif.
- Animations GLB : cadence adaptée par type et vitesse réelle, transitions attaque plus rapides, séquences complètes sans boucle involontaire ; mouvements de bras plus amples pour les zombies de secours.
- Animations de mort, modèles, dégâts et cadence de combat conservés.

## V2.3.1 — impact et affrontement des boss
- Indicateur directionnel de dégâts, marqueurs distincts pour le corps, la tête et l’élimination ; recul visuel orienté selon la provenance.
- Boss : nom et PV exacts, avertissement avant le coup, fenêtre d’esquive ; la portée, la cadence et les dégâts de base sont conservés.
- Cadavres : chute orientée, maintien des proportions, disparition progressive par enfoncement, maximum quatre cadavres.
- Effets de score bornés en nombre ; armes, économie, progression, navigation et fichiers GLB inchangés.

## V2.3.0 — nouveaux personnages GLB
- Trois types ordinaires : livreur de pizza, touriste en vacances, clown forain ; alternance à l’apparition sur les trois cartes.
- Boss alternés à chaque manche de boss : mascotte éventrée et directeur du supermarché. Santé, cadence, dégâts et règles existantes conservés.
- Animations originales Idle/Walk ou Skate/Attack/Hit ; Special en variante visuelle toutes les trois attaques des boss.
- Maximum de cinq modèles ordinaires détaillés et une place réservée au boss ; anciens modèles en secours ou au-delà du budget. Géométries, textures et clips partagés, squelette individuel.
- Chargement asynchrone, proportions adaptées aux hitboxes existantes, animation distante moins fréquente.

## V2.2.1 — déplacements continus
- Poursuite directe lorsque le sol est dégagé, raccourcis vérifiés sur plusieurs cases, arrondis par inertie et évitement local avec côté mémorisé.
- Les champs de navigation existants restent la référence pour les portes, barricades, niveaux et escaliers ; dégagement des trajectoires avec rayon et hauteur.
- Vitesse d’animation filtrée et transitions Skate/Idle stabilisées ; orientation des zombies en approche extérieure liée au déplacement réel.
- Aucune modification du nombre de zombies, des dégâts ou des armes.

## V2.2.0 — prototype livreur de pizza
- Modèle original GLB animé : squelette individuel, animations Idle/Skate/Attack, texture et géométrie partagées.
- Jusqu’à cinq livreurs simultanés sur les trois cartes, zombies classiques conservés au-delà ; boss inchangés.
- Échelle adaptée au gabarit existant, orientation +Z, pizza attachée à la main et animation distante moins fréquente.
- En cas d’échec de chargement, les zombies classiques restent jouables.

## V2.1.3 — proportions du pistolet de départ
- Pistolet à confettis : longueur FPS de 0,449 à 0,252 unité (-44 %) ; prises des mains rapprochées, accessoire de recharge réduit, cadrage et point de départ des tirs mis à jour.
- Les neuf autres armes, notamment le modèle GLB de la guitare-tronçonneuse, sont inchangées. Aucun changement de statistiques ni de mécanique.

## V2.1.2 — ergonomie visuelle FPS et rechargements
- Les dix armes GLB disposent de proportions FPS individualisées (échelle du modèle +23 à +32 %), d'un cadrage adapté à la largeur d'écran et de points de prise calculés à partir des coordonnées de chaque modèle. Le modèle de la caisse mystère conserve son échelle précédente.
- Main droite stable, main gauche articulée : paumes, quatre doigts, pouce, gants sans doigts, poignets, manche et brassard. Avant-bras alignés entre le poignet et une ancre hors champ, sans allocation de modèles à chaque image.
- Six phases de recharge à progression continue : lâcher, atteindre, récupérer, insérer, verrouiller, reprendre. Accessoire spécifique tenu dans la paume (tambour, tartine, bande, boule, batterie, etc.), pièces du GLB animées et clics synchronisés. Pourcentage de recharge dans le HUD.
- Temps, munitions, dégâts, cadence et atouts inchangés. Validation automatisée des positions, de la continuité et du retour à la prise. Le rendu et les éventuelles intersections des doigts restent à contrôler sur iPhone.

## V2.1.1 — arsenal complet et effets personnalisés
- Dix modèles GLB : ajout de la mitraillette à bonbons, du fusil à ventouses électriques et du propulseur de gnomes (resp. smg, laser, cowboy). Tous accessibles via le mode arsenal et le parcours normal existant.
- Dix projectiles visuels distincts : confettis, bonbons, tartines, fusées, boules de bowling, flamants, miel, ondes, ventouses et gnomes. Trajectoires, vitesse visuelle, couleurs, rotation, sons, recul, animation de recharge et pièces mobiles propres à chaque arme.
- Effets regroupés dans un module commun, géométrie et matériaux réutilisés, 64 projectiles visuels maximum, trois projectiles visibles maximum par rafale de plombs, nettoyage lors d'une nouvelle partie. Aucune collision supplémentaire.
- Dégâts, cadence, munitions, progression et détection instantanée des impacts conservés pour ne pas modifier l’équilibrage. Les projectiles ont une trajectoire cosmétique, pas une nouvelle physique de dégâts. Tester le cadrage, les pièces animées et les FPS sur iPhone.

## V2.1.0 — refonte graphique, première étape : armes
- Sept GLB originaux importés avec textures embarquées : pistolet à confettis, fusil toaster, gatling feu d’artifice, canon bowling, bazooka flamant rose, lance-ruche à miel et guitare-tronçonneuse.
- Modèles chargés à la demande depuis les fichiers locaux, cache par arme, géométrie de secours si un fichier échoue. Le chargement ne bloque pas la partie et ne remplace pas une arme qui a été entre-temps échangée.
- Modèles orientés vers la visée, dimensions adaptées à la vue FPS, point de bouche ajusté et rotor de la gatling animé. Les effets statiques nommés FX sont masqués au profit des effets de tir existants.
- Correspondances provisoires des armes : pistolet/pistol, toaster/pompe, gatling/lourd, bowling/sniper, bazooka/gros, ruche/frelon, guitare/eventail. Les statistiques et mécaniques existantes sont conservées ; les nouvelles armes ne sont pas encore dotées d’effets spécifiques.
- Les sept fichiers d’origine sont préservés ; environ 20 000 triangles chacun, chargés individuellement (1–2 Mo). Vérifier sur iPhone le cadrage FPS et la fluidité, surtout lors du premier chargement. Le paramètre de lanceur `?arsenal=1` ouvre un choix d’arme de départ, réservé aux essais et absent du mode normal.

## V2.0.7 — sensations arcade et identité visuelle
- Trois silhouettes de zombies (forain, mécano, fêtard), réactions amplifiées, animation de chute avant disparition (quatre corps maximum, exclus des collisions et de la manche).
- Détonations et flashs distincts par type d’arme, particules colorées, cartouche visible et clics de recharge. Sons procéduraux originaux, sans téléchargement audio.
- Relief du sol et veinage du bois, normales alignées aux textures, lumière distincte par carte, affiches thématiques sans collision et éloignées des interactions.
- Aucun changement des dégâts, cadences, prix, temps de rechargement ou progression. Vérifier visuellement et auditivement sur iPhone.

## V2.0.6 — rotations et sensations de tir
- Rotation des zombies pilotée par une seule direction filtrée, angle court et vitesse de rotation plafonnée ; séparation de foule sans rotation imposée, démarche liée au déplacement réel.
- Recul visuel par famille d’armes, rechargement progressif avec main de soutien, mouvements en marche/visée, flash positionné à la bouche de l’arme et réaction corporelle aux impacts.
- Dégâts, cadence, durée de rechargement, prix et progression inchangés. Tester les rotations et animations sur iPhone.

## V2.0.5 — distributeurs et animation
- Même famille de distributeurs inspirée du carnaval sur les trois cartes : vitrines, bouteilles, enseignes, couleurs et symboles, caisses, améliorations et panneaux de courant.
- Positions fixes revues contre des murs, emprise adaptée à la géométrie et au niveau ; progression, prix, pièces à ramasser et zones d’effet des pièges conservés. Le levier du piège du carnaval est déplacé près du mur.
- Bouteilles et détails rigides répétés instanciés, matériaux des modèles d’armes réutilisés, ombres de contact et yeux des zombies partagés. Animation visible des jambes et des bras, sans modifier la difficulté.
- Tester sur iPhone les interactions, le téléporteur et la caisse à l’étage, puis les zombies en groupe.

## V2.0.4 — décors et déplacements
- Murs fixes des trois cartes regroupés par matériau et secteur (instancing GPU), géométrie et ombres conservées. Portes et barricades restent indépendantes.
- Fête foraine : collisions du joueur avec les machines/coffres existants, selon leur hauteur ; dégagement possible si chevauchement initial, réception du toit vérifiée.
- Zombies : contournement local des décors enregistrés en complément du chemin existant ; passage de secours si aucune direction dégagée (évite les blocages de manche). Séparation moins brutale, respect des niveaux, orientation dans le sens du déplacement.
- Vérifier sur iPhone les FPS, les interactions aux machines, le passage sous l’escalier et les vagues autour des décors.

## V2.0.3 — toit et rendu mobile
- Sorties du toit : état de chute, recherche locale d’une zone libre si la réception chevauche un mur, collisions avec les équipements du toit.
- Rendu : recyclage des effets courts (particules, douilles, traînées), sans ombres dynamiques pour ces petits effets ; silhouettes murales 2D et modèle 3D complet conservé en main.
- Mode Auto (mobile) facultatif, résolution dynamique et compteur FPS. Modes Élevés/Légers inchangés.
- Tests de régression : `node --test tests/regression.test.cjs`.

## V2.0.2 — accès à l’étage et performances
- Fête foraine : marches ouvertes, palier surélevé à 1,80 m, passage sous l’escalier, ouverture de toiture et navigation au sol/à l’étage distincte.
- Les trois cartes : recalcul du chemin des zombies lors d’un changement de case ou de topologie au lieu de quatre fois par seconde en permanence ; matériaux de traînées de tir réutilisés.
- À tester sur iPhone : passage sous l’escalier debout, montée par le bas, accès au toit et retour.

## V2.0.1 — fondations
- Trois cartes séparées et modèles 3D partagés, sans changement des géométries.
- Rendu arrêté pendant la pause, nettoyage de l'état de partie, perte de focus et pause en arrière-plan.
- Mini-carte à 10 Hz ; navigation corrigée pour coordonnées négatives ; apparition de secours si aucune barricade accessible.

## Tester
Servir ce dossier via un serveur HTTP statique (par exemple `python3 -m http.server 8000`), puis ouvrir `http://localhost:8000/`. Une connexion Internet est requise pour Three.js et les polices existantes. Ne pas modifier le déploiement GitHub Pages de main pour tester cette branche.

Checklist : démarrage des trois cartes, choix de manche/difficulté, tirs et armes murales, passage manche 2/3, ouverture des portes, pause/reprise, changement d'application, mort et nouvelle partie, commandes tactiles. Comparer les FPS sur un vrai iPhone avant d'intégrer à main.

