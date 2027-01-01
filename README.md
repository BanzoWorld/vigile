<p align="center">
  <img src="docs/logo.svg" alt="Vigile logo" width="360">
</p>

<h1 align="center">Vigile</h1>

<p align="center"><em>Check a project before you install it, without reading 200 files.</em></p>

<p align="center">
  <a href="https://github.com/BanzoWorld/vigile/actions/workflows/tests.yml"><img src="https://github.com/BanzoWorld/vigile/actions/workflows/tests.yml/badge.svg" alt="tests"></a>
  <img src="https://img.shields.io/badge/node-20.12%2B-blue" alt="Node 20.12 or later">
  <img src="https://img.shields.io/badge/engine-0%20dependencies-brightgreen" alt="engine with no dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://banzoworld.github.io/vigile/"><b>Try it online</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#what-it-checks">What it checks</a> ·
  <a href="#measured-results">Results</a> ·
  <a href="#limits">Limits</a> ·
  <a href="README.fr.md">Français</a>
</p>

Paste a GitHub, Hugging Face, npm or PyPI link, or open a ZIP. Vigile reads the code and tells you what is dangerous, on which line, and what to do about it. It never runs anything.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshot-light.png">
    <img src="docs/screenshot-dark.png" alt="Vigile scanning pypackscate, a fake Python package: 9 alerts, the suspicious line highlighted and the hidden code decoded below it" width="100%">
  </picture>
</p>

## Install

**Nothing to install**: [banzoworld.github.io/vigile](https://banzoworld.github.io/vigile/) works in any recent browser. The scan runs on your machine.

**Windows**: [Vigile-installation.exe](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-installation.exe), or the [portable version](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-portable.exe).

> The app is not signed, because certificates cost money, so Windows may show “Windows protected your PC”. To check that your file was built from this code: `gh attestation verify Vigile-installation.exe -R BanzoWorld/vigile`.

**Linux** (Debian, Ubuntu): [Vigile-linux.deb](https://github.com/BanzoWorld/vigile/releases/latest/download/Vigile-linux.deb).

**Chrome, Edge, Brave extension**: unzip [vigile-extension.zip](https://github.com/BanzoWorld/vigile/releases/latest/download/vigile-extension.zip), open `chrome://extensions`, turn on developer mode, then “Load unpacked”.

**Terminal**, with Node 20.12 or later:

```bash
npx github:BanzoWorld/vigile github.com/owner/project
npx github:BanzoWorld/vigile pip install package
npx github:BanzoWorld/vigile ./archive.zip
```

English or French is picked from your system. You can switch at the bottom of the window, or with `--lang en`.

## What it checks

- **What runs by itself**: npm scripts, `setup.py`, VS Code tasks, build steps, AI assistant hooks.
- **Hidden code**: base64, zlib, XOR, invisible characters, code pushed off-screen.
- **Behavior**: stealing passwords, keys or crypto, spying, remote control.
- **AI models**: pickle files are read without being loaded.
- **Dependencies**: compared with the [OpenSSF](https://github.com/ossf/malicious-packages) list of malicious packages.

One clue is not enough: reading a cookie can be normal, reading it and sending it to Discord is not.

## Measured results

On packages from the [Datadog dataset](https://github.com/DataDog/malicious-software-packages-dataset) that were not used for tuning, before the OpenSSF list was added:

| Samples | Flagged |
|---|---|
| Hijacked npm packages | 67 of 73 |
| Malicious npm packages | 196 of 248 |
| Malicious Python packages | 150 of 183 |
| Hijacked Python packages | 4 of 8 |
| AI assistant skills | 27 of 70 |
| Healthy projects | 10 of 227 |

Of the 10 healthy projects flagged, 7 are hacking, activation or code encryption tools. The other 3 were mistakes, 2 of them fixed since.

## Limits

- **No alert does not mean safe.** About one malicious package in five got through.
- Whatever a project downloads later cannot be seen.
- The inside of a compiled program cannot be read: Vigile gives you its hash to check on VirusTotal.
- On the web page, GitHub allows about ten scans per hour. The app does not have this limit.

## Contributing

Most useful: a healthy project flagged by mistake, or a malicious one that gets through. Open an [issue](https://github.com/BanzoWorld/vigile/issues) with the link, without attaching any malicious file.

```bash
npm test         # tests
npm run build    # rebuilds dist/
cd desktop && npx @tauri-apps/cli build    # desktop app, needs Rust
```

Clues are in `src/engine/signals.js`, combinations in `src/engine/verdicts.js`. The code is commented in French, and the English texts are in `src/i18n/en.js`.

## License

MIT. Third-party material in [NOTICE](NOTICE).
