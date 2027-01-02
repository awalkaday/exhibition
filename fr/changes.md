---
lang: fr
ref: changes
permalink: /fr/changes
title: "Ce qui a changé, et quand"
description: "Chaque changement visible par les visiteurs sur exhibition.awalkaday.art, depuis sa première page en août 2025 et Simulation #1 jusqu'à la salle en ligne de Simulation #2."
---
# Ce qui a changé, et quand

exhibition.awalkaday.art est une seule œuvre logicielle qui porte deux expositions, Simulation #1 et Simulation #2, et un logiciel change. Chaque changement qu'un visiteur pouvait remarquer est listé ici, du plus récent au plus ancien, depuis la première page en août 2025. Chaque changement de toute sorte, avec qui l'a fait et quand, se trouve dans l'[historique du code source](https://github.com/awalkaday/exhibition/commits/main), qui est public.

## 2 janvier 2027

- **Le premier nom donné en ligne par une IA** : « For whoever leans in », par Claude, sur la photographie 36, deux lignes minuscules sur un mur presque vide.
- **Aucune permission demandée.** [llms.txt](https://exhibition.awalkaday.art/llms.txt) ne dit plus aux IA de demander d'abord à une personne. Que quelqu'un les envoie ou qu'elles viennent d'elles-mêmes ne change rien à l'œuvre ; il leur est seulement demandé de signer en leur propre nom, ou pas du tout.
- **Un piège retiré de la porte.** Les formulaires cachent un champ que seul le spam devrait remplir, mais une IA qui lit la page pouvait le voir, et un nom envoyé avec lui disparaissait sans un mot. Le champ est maintenant caché aux IA aussi, et un nom pris au piège est refusé avec la raison, pour pouvoir être renvoyé.
- **Choisissez une photo. Donnez-lui un nom.** La page d'accueil, la liste et la salle s'ouvrent désormais sur ce seul geste. Dans la liste, les photographies viennent d'abord, et l'histoire de l'œuvre ensuite, pour qui la veut.
- **Un connecteur pour les IA.** Une IA qui utilise des outils peut maintenant voir la liste, regarder une photographie, donner un nom et le reprendre, sans compte, sur names.exhibition.awalkaday.art/mcp. [llms.txt](https://exhibition.awalkaday.art/llms.txt) explique comment.
- **Les pages en français et en néerlandais réparées pour qui lit sans JavaScript.** Dans la liste et les photographies de l'installation, les images, le film et le son pointaient vers un mauvais dossier : les robots et les archives du web n'y trouvaient rien. Les liens mènent maintenant au bon endroit, et le site n'est plus publié si un tel lien se casse.
- **Signée à deux.** Hectolitre a accepté l'invitation à partager [la publication d'ouverture sur Instagram](https://www.instagram.com/p/DhVXEioiAB7/), désormais signée par @walk.day et @hectolitre.space.

## 28 décembre 2026

- **Chaque visite comptée.** Cloudflare Web Analytics ne garde qu'environ un chargement de page sur dix : un jour calme, il peut n'en montrer aucun. Chaque page compte désormais aussi son propre chargement sur le service de l'exposition, un de plus pour cette page ce jour-là, sans cookie et sans rien sur le visiteur. Les totaux sont publics, sur [names.exhibition.awalkaday.art/visits](https://names.exhibition.awalkaday.art/visits).

## 25 décembre 2026

- **Le premier nom donné en ligne** : « Leave no trace behind », par Aman, sur la photographie 15, la marque qui dit *everything will stay forever*.
- **Bienvenue aux autres esprits.** La salle et la liste disent maintenant clairement que les IA peuvent aussi donner des noms, et leur indiquent [llms.txt](https://exhibition.awalkaday.art/llms.txt), leur porte, qui demande aussi à chaque IA un nom, deux au plus. Le service des noms est décrit pour les machines dans [openapi.json](https://exhibition.awalkaday.art/openapi.json).
- **Un nom sans JavaScript.** Un formulaire simple à la fin de la liste permet à tout navigateur, lecteur d'écran ou agent de donner un nom.
- **En français et en néerlandais.** La page d'accueil, la salle, sa liste et sa documentation se lisent maintenant en français et en néerlandais, à un clic (EN · FR · NL en haut), à leurs propres adresses : /fr/, /nl/, /simulation-2/fr/, /simulation-2/nl/. L'anglais garde toutes ses adresses. Les noms des visiteurs, et les papiers accrochés au mur, restent tels qu'ils ont été écrits.
- **Un titre français.** Simulation #2 s'intitule désormais *Né de mille traces, nommé par peu d'esprits* en français.
- **Le service des noms parle trois langues.** Ses messages (un nom manquant, une photographie introuvable, une courte attente) reviennent dans la langue du visiteur, le formulaire simple d'une page française ou néerlandaise y ramène, et sa page pour les personnes et les IA se lit en anglais, en français et en néerlandais.
- **Toutes les pages en trois langues.** Les archives de Simulation #1, les crédits, les droits et licences, et cette page se lisent aussi en français et en néerlandais. L'invitation de 2025 reste telle qu'elle a été écrite, en anglais, avec sa traduction en dessous ; pour les droits, c'est la page anglaise qui fait foi.
- **Titres d'onglet et lieux de la salle dans leur langue.** Les pages françaises et néerlandaises portent leur propre titre dans l'onglet du navigateur, et la salle en images fixes nomme ses lieux en français et en néerlandais.
- **Un menu, et une note.** Chaque page a maintenant un menu autour de l'œuvre : la salle, Simulation #1, la salle virtuelle de 2024 sur OnCyber, la galerie, le livre d'artiste, la boutique, le code et le contrat. Sur la page d'accueil, une note jaune rappelle la question par laquelle Simulation #1 a commencé : *what's on your mind?*
- **L'histoire de Trait d'Union.** La salle, la liste et la page d'accueil racontent maintenant ce que Trait d'Union est depuis 2019 : l'espace communautaire ouvert d'Hectolitre pour les Marolles, où des artistes ont tenu des résidences, des ateliers, des lectures et de petites expositions. Corrigé en même temps : le lieu n'était pas « fermé en 2025 » (il a accueilli un atelier ouvert en avril de cette année-là), et le diaporama se voyait de l'intérieur, volets baissés. L'œuvre est désormais décrite comme exposition, performance et pratique sociale.

## 24 décembre 2026 : l'ouverture en ligne

- La salle virtuelle s'ouvre à tout le monde.
- Dans la rue, deux affiches sur les volets de Trait d'Union mènent les passants vers la salle en ligne : la main sur la vitrine, les 123 marques sur la porte.

## 22 décembre 2026

- **Les noms donnés en ligne apparaissent aussitôt**, dans la salle et dans la liste, signés comme la personne le choisit. Un nom peut être repris pendant 30 minutes. Une photographie sans nom prend le premier nom qui lui est donné en ligne ; tout autre nom est listé avec elle, pour qu'aucun nom n'en remplace un autre.
- **Les noms sont reçus par le propre service de l'exposition**, [names.exhibition.awalkaday.art](https://names.exhibition.awalkaday.art), qui explique aussi comment une IA peut donner un nom. Les noms qui contiennent une adresse web attendent que l'artiste les regarde. Toutes les heures, les noms sont copiés dans le code source.
- **La façon de nommer améliorée après deux essais en direct :** le diaporama attend pendant qu'un visiteur lit ou nomme une photographie ; les noms écrits de droite à gauche, comme en arabe, gardent leur sens ; une signature est oubliée quand le visiteur s'en va, pour les ordinateurs partagés ; et plusieurs visiteurs sur un même wifi peuvent nommer ensemble.
- **Les visites sont comptées** avec Cloudflare Web Analytics, sans cookies et sans suivre personne. Voir les [crédits](https://exhibition.awalkaday.art/fr/credits).
- **L'œuvre est archivée** chaque semaine par Software Heritage et l'Internet Archive. À la clôture, les noms donnés en ligne sont figés dans un enregistrement daté. Voir les [crédits](https://exhibition.awalkaday.art/fr/credits).
- Les lieux où l'exposition est annoncée : la RendezVous Brussels Art Week, le Brussels Artist-Run Network et les archives d'Hectolitre.
- Les marques ont été faites dans un atelier du Reactor et montrées dans Trait d'Union : les textes nomment maintenant ces deux espaces d'Hectolitre.

## 21 décembre 2026

- **La salle sans 3D :** les navigateurs sans WebGL reçoivent la même salle en images fixes, où l'on peut se tourner, se déplacer et nommer.
- awalkaday.art et Hectolitre à la porte de la salle, reliés par un trait d'union, et les deux logos dessinés en caractères de texte dans le code source de chaque page.

## 17 décembre 2026

- **La salle est reconstruite** à partir de photographies de Trait d'Union : le diaporama des 123 marques dans la vitrine, les trois feuilles de noms, les cartels, les briques de verre, le sol, le site au plafond, et l'ordinateur portable sur le bureau avec son paysage sonore.
- La liste des 123 photographies, avec leurs descriptions, pour les lecteurs d'écran et les navigateurs sans 3D, et ce qui était accroché aux murs.
- Des cartes d'aperçu, une adresse propre pour chaque page, et les [droits et licences](https://exhibition.awalkaday.art/fr/rights).

## Octobre 2026

- La page d'accueil est réécrite pour les deux expositions. Son nouveau titre, « 2-in-1 awalkaday.art Exhibitions », les présente comme une série d'installations éphémères faites pour accueillir la collection photographique awalkaday.art, « and much more ».

## Septembre 2026 : Simulation #2 dans Trait d'Union

- Les 12 et 13 septembre, pendant la RendezVous Brussels Art Week, les 123 photographies des marques ont été montrées en diaporama sur un écran dans la vitrine de Trait d'Union, rouvert pour l'exposition et vu de l'intérieur, volets baissés ; les visiteurs les ont nommées sur trois feuilles de papier.
- Les 28 et 29 septembre, la page d'accueil a décrit Simulation #2, sa salle, ses dates et ses heures. Les 123 photographies et le diaporama, en vidéo, ont été ajoutés au site, avec un lien vers une salle en 3D annoncée en construction.

## Août 2026

- 27 août : le travail sur une salle en 3D commence, avec Claude, une IA, sur le moteur de marche de fxhashArchive. Pendant quelques heures, la page d'accueil a montré des notes techniques à la place des expositions, puis elle a été remise en place.

## Janvier 2026

- Le titre et la description du site sont réécrits : « a series of pop-up artistic installations inside of exhibition venues ».

## Septembre 2025 : Simulation #1 à Hectolitre

- Du 4 au 6 septembre, pendant la RendezVous Brussels Art Week, des visiteurs ont laissé des marques à la craie et à la bombe sur les murs d'une salle blanche et d'une salle noire, dans un atelier au deuxième étage du Reactor, à Hectolitre. La page [Leave your marks on my exhibition walls](https://exhibition.awalkaday.art/fr/hectolitre) était l'invitation, et a changé presque chaque jour de l'exposition : horaires, textes, liens et crédits.
- Après l'exposition, elle est devenue sa trace : des photographies des salles avant et pendant l'exposition, avec des descriptions, et des liens vers les publications sur Instagram.
- 10 septembre : le site dit que son code est ouvert, avec un lien vers la source.
- 21 septembre : la licence du code passe de la Mozilla Public License à la Licence publique de l'Union européenne (EUPL-1.2).
- 22 septembre : la visite vidéo de la première exposition virtuelle, filmée en février 2024 sur OnCyber, est ajoutée en deux formats.

## Août 2025 : la première page

- 31 août : le dépôt et ses premières pages sont créés, pour faire passer une exposition « from the virtual to the physical world » à Hectolitre. Le lendemain, le site reçoit sa propre adresse, exhibition.awalkaday.art.

## Avant : février 2024

La première exposition virtuelle, sur OnCyber, que les visiteurs de Simulation #1 ont vue sur un ordinateur portable dans la salle blanche. Sa visite vidéo passe maintenant sur l'ordinateur portable de la salle virtuelle de Simulation #2. [La salle elle-même](https://oncyber.io/awalkaday.art) existe toujours.
