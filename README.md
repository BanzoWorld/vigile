<p align="center">
  <img src="docs/logo.svg" alt="Logo Vigile" width="360">
</p>

<h1 align="center">Vigile</h1>

<p align="center"><em>Vérifie un projet avant de l’installer, sans lire 200 fichiers.</em></p>

<p align="center">
  <a href="https://github.com/BanzoWorld/vigile/actions/workflows/tests.yml"><img src="https://github.com/BanzoWorld/vigile/actions/workflows/tests.yml/badge.svg" alt="tests"></a>
  <img src="https://img.shields.io/badge/node-20.12%2B-blue" alt="Node 20.12 ou plus">
  <img src="https://img.shields.io/badge/moteur-0%20d%C3%A9pendance-brightgreen" alt="moteur sans dépendance">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-green" alt="licence MIT"></a>
</p>

<p align="center">
  <a href="#utiliser">Utiliser</a> ·
  <a href="#ce-quil-vérifie">Ce qu’il vérifie</a> ·
  <a href="#résultats-mesurés">Résultats</a> ·
  <a href="#limites">Limites</a> ·
  <a href="#contribuer">Contribuer</a>
</p>

Donne un lien GitHub, Hugging Face, npm ou PyPI, ou un ZIP. Vigile lit le code et dit en français ce qui est dangereux, à quelle ligne et quoi faire. Il n’exécute jamais rien.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/capture-clair.png">
    <img src="docs/capture-sombre.png" alt="Vigile analyse pypackscate, un faux paquet Python : 9 alertes, la ligne suspecte surlignée et le code caché décodé en dessous" width="100%">
  </picture>
</p>

> **In English:** Vigile reads a GitHub, Hugging Face, npm or PyPI project and reports malicious behaviour before you install it. Nothing is ever executed. The interface is in French.

## Utiliser

**Windows** : télécharge [Vigile-installation.exe](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-installation.exe), ou la [version portable](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-portable.exe) qui se lance sans installation.

> L’application n’est pas signée, car un certificat est payant. Windows peut donc afficher « Windows a protégé votre ordinateur ». Pour vérifier que ton fichier vient bien de ce code : `gh attestation verify Vigile-installation.exe -R BanzoWorld/vigile`.

**Linux** (Debian, Ubuntu) : [Vigile-linux.deb](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-linux.deb).

**Mac, ou sans rien installer** : ouvre [vigile.html](https://github.com/BanzoWorld/vigile/releases/latest/download/vigile.html) dans ton navigateur.

**Extension Chrome, Edge, Brave** : décompresse [vigile-extension.zip](https://github.com/BanzoWorld/vigile/releases/latest/download/vigile-extension.zip), va sur `chrome://extensions`, active le mode développeur, puis « Charger l’extension non empaquetée ».

**Terminal**, avec Node 20.12 ou plus :

```bash
npx github:BanzoWorld/vigile github.com/auteur/projet
npx github:BanzoWorld/vigile pip install paquet
npx github:BanzoWorld/vigile ./archive.zip
```

## Ce qu’il vérifie

- **Ce qui part tout seul** : scripts npm, `setup.py`, tâches VS Code, étapes de compilation, hooks d’assistants IA.
- **Le code caché** : base64, zlib, XOR, caractères invisibles, code repoussé hors de l’écran.
- **Les comportements** : vol de mots de passe, de clés ou de crypto, espionnage, contrôle à distance.
- **Les modèles d’IA** : les fichiers pickle sont lus sans être chargés.
- **Les dépendances** : comparées à la liste [OpenSSF](https://github.com/ossf/malicious-packages) des paquets malveillants.

Un indice seul ne suffit pas : lire un cookie peut être normal, le lire puis l’envoyer sur Discord ne l’est pas.

## Résultats mesurés

Sur des paquets de la [base Datadog](https://github.com/DataDog/malicious-software-packages-dataset) qui n’ont pas servi au réglage, et avant l’ajout de la liste OpenSSF :

| Échantillons | Alertes |
|---|---|
| Paquets npm piratés | 67 sur 73 |
| Faux paquets npm | 196 sur 248 |
| Faux paquets Python | 150 sur 183 |
| Paquets Python piratés | 4 sur 8 |
| Skills pour assistants IA | 27 sur 70 |
| Projets sains | 10 sur 227 |

Parmi les 10 projets sains signalés, 7 sont des outils de piratage, d’activation ou de chiffrement de code. Les 3 autres étaient des erreurs, dont 2 corrigées depuis.

## Limites

- **Aucune alerte ne veut pas dire sûr.** Environ un paquet malveillant sur cinq est passé.
- Ce qu’un projet télécharge plus tard n’est pas visible.
- L’intérieur d’un programme compilé n’est pas lisible : Vigile donne son empreinte à vérifier sur VirusTotal.
- Depuis la page web, GitHub limite à une dizaine d’analyses par heure. L’application n’a pas cette limite.

## Contribuer

Le plus utile : un projet sain signalé à tort, ou un projet piégé qui passe. Ouvre une [issue](https://github.com/BanzoWorld/vigile/issues) avec le lien, sans joindre de fichier malveillant.

```bash
npm test         # tests
npm run build    # recrée dist/
cd desktop && npx @tauri-apps/cli build    # application de bureau, avec Rust
```

Les indices sont dans `src/engine/signals.js`, les combinaisons dans `src/engine/verdicts.js`.

## Licence

MIT. Éléments tiers dans [NOTICE](NOTICE).
