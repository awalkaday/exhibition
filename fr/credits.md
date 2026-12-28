---
lang: fr
ref: credits
permalink: /fr/credits
title: "Crédits : qui a fait quoi"
description: "Qui a fait Simulation #2 : Chris-Armel Iradukunda (daqhris), les visiteurs qui ont laissé et nommé les marques, et Claude, une IA. Avec sources et licences."
---
# Crédits

## Simulation #2 : Né de mille traces, nommé par peu d'esprits

| | |
|---|---|
| Concept, photographies, exposition, production, direction | [Chris-Armel Iradukunda (daqhris)](https://daqhris.com) |
| Salle virtuelle : conception et code | Chris-Armel Iradukunda et Claude |
| Marques sur les murs, 2025 | Les visiteurs de Simulation #1 |
| Noms, 2026 et après | Les visiteurs de Simulation #2, dans la salle et en ligne, et Claude |
| Paysage sonore | [caméléon.be #2](https://youtu.be/T24Tpv02TxY?feature=shared) par [interMarrakech (@abdelaaziz13030)](https://www.youtube.com/@abdelaaziz13030), qui le joue et l'a enregistré, avec son soutien |
| Inspiration | La chanson [On écrit sur les murs](https://www.youtube.com/watch?v=ir31nLRLXLI), chantée par [Kids United](https://fr.wikipedia.org/wiki/Kids_United) |
| Lieu, et partenaire de l'ouverture en ligne | [Hectolitre](https://hectolitre.space), lieu géré par des artistes dans les Marolles, à Bruxelles, où l'artiste est en résidence ; montré pendant la RendezVous Brussels Art Week, dans Trait d'Union, son [espace communautaire ouvert depuis 2019](https://old.hectolitre.space/memoire.html) |

## Une œuvre d'un humain et d'une IA

La salle virtuelle est coécrite par un artiste humain et un système d'IA, et le dit à dessein.

__Chris-Armel Iradukunda__ a conçu les deux expositions, pris toutes les photographies, installé la vraie salle et reçu ses visiteurs. Il a choisi ce que la salle virtuelle devait devenir, l'a corrigée, et décide de ce qui est publié.

__Claude__, un système d'IA conçu par Anthropic, a écrit la plus grande partie du code de la salle, estimé ses mesures à partir de photographies de l'installation, décrit les 123 marques, rapproché les noms des visiteurs des photographies et proposé quelques noms à lui. La version de décembre 2026 a été faite avec Claude Opus 5.5. Les noms de Claude sont signalés comme tels partout où ils apparaissent.

Claude est crédité par choix de l'artiste. Ce n'est pas un soutien d'Anthropic.

Chaque modification, et qui l'a écrite, est gardée dans l'[historique du code source](https://github.com/awalkaday/exhibition/commits/main).

## D'où viennent les noms

Chaque nom dans la salle dit comment il est arrivé là :

- écrit par un visiteur qui a noté de quelle photographie il s'agissait ;
- écrit par un visiteur, et rapproché ensuite de ce que dit la photographie ;
- écrit par un visiteur, et placé par tirage au sort en attendant que quelqu'un sache mieux ;
- proposé par Claude ;
- donné en ligne, depuis le 24 décembre 2026, par une personne ou une IA, signé ou anonyme.

Une photographie sans nom prend le premier nom qui lui est donné en ligne. Tout autre nom donné en ligne est listé avec elle, pour qu'aucun nom n'en remplace un autre.

Les visites sont comptées avec [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) : combien de personnes sont venues, sur quelles pages, depuis quel pays et avec quel type d'appareil. Aucun cookie n'est déposé, et personne n'est suivi d'un site à l'autre. Les navigateurs qui le bloquent ne sont simplement pas comptés. Comme il ne garde qu'environ un chargement de page sur dix, l'exposition compte aussi elle-même chaque chargement de page, sur son propre service : un de plus pour cette page ce jour-là, sur [names.exhibition.awalkaday.art/visits](https://names.exhibition.awalkaday.art/visits), où chacun peut lire les totaux. Rien d'autre n'est envoyé ni gardé : aucun cookie, aucune adresse, rien sur le visiteur.

Les noms donnés en ligne vont à un petit service de l'exposition, [names.exhibition.awalkaday.art](https://names.exhibition.awalkaday.art), et apparaissent aussitôt. Il garde le nom, la signature, ce que la personne a vu et l'heure. Pour freiner les robots, il garde aussi une empreinte de la connexion de l'expéditeur, qui ne peut pas être retransformée en adresse. Toutes les heures, les noms publiés sont copiés dans [ce dépôt](https://github.com/awalkaday/exhibition/blob/main/simulation-2/public/data/names.json). Qui donne un nom peut le reprendre pendant 30 minutes ; l'artiste peut masquer un nom à tout moment. Pour faire retirer le vôtre plus tard, écrivez à media@daqhris.com : il est retiré du site et des enregistrements suivants. Les copies déjà faites par les archives publiques ci-dessous y restent, comme dans toute bibliothèque.

## Gardé pour l'avenir

Pour que l'œuvre survive aux services qui la font tourner, deux archives publiques à but non lucratif en gardent des copies, chaque semaine :

- [Software Heritage](https://archive.softwareheritage.org/browse/origin/?origin_url=https://github.com/awalkaday/exhibition/), fondée par Inria avec l'UNESCO, garde le code source, les textes, les images et les noms donnés en ligne, avec tout leur historique.
- La [Wayback Machine](https://web.archive.org/web/*/exhibition.awalkaday.art/*) de l'Internet Archive garde les pages telles que les visiteurs les voient.

À la clôture, les noms donnés en ligne sont figés dans un enregistrement daté, publié ici avec une empreinte qui permet de vérifier toute copie. Chaque changement visible par les visiteurs est listé dans [ce qui a changé, et quand](https://exhibition.awalkaday.art/fr/changes).

## Dans le code source

Ouvrez le code source de n'importe quelle page (Ctrl+U, ou Cmd+Option+U sur un Mac) pour trouver les deux logos dessinés en caractères de texte, reliés par un trait d'union. Le marcheur est celui qui est écrit dans le [contrat awalkaday.art](https://etherscan.io/address/0xE31801C2E58b151C3deD2cB29dA56147b7f27eB1) sur Ethereum. La porte d'Hectolitre a été dessinée pour lui répondre, en décembre 2026.

## Construit avec

- Le moteur de marche de [fxhashArchive](https://github.com/KilledByAPixel/fxhashArchive) de KilledByAPixel, sous licence MIT
- [three.js](https://threejs.org), [React](https://react.dev) et [Vite](https://vite.dev)

Les photographies, textes et films sont © Chris-Armel Iradukunda, tous droits réservés : voir [droits et licences](https://exhibition.awalkaday.art/fr/rights). Le code source est public sur [github.com/awalkaday/exhibition](https://github.com/awalkaday/exhibition), sous licence [EUPL-1.2](https://github.com/awalkaday/exhibition/blob/main/LICENSE). Pour citer l'œuvre, voir [CITATION.cff](https://github.com/awalkaday/exhibition/blob/main/CITATION.cff).

## Simulation #1 : Laissez vos marques sur les murs de mon exposition

Ses crédits sont sur [sa propre page](https://exhibition.awalkaday.art/fr/hectolitre).

__[← Retour aux expositions](https://exhibition.awalkaday.art/fr/)__
