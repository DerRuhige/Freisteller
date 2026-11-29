# Freisteller

**Built with [Mistral AI](https://mistral.ai) — Made in Europe 🇪🇺**

Freisteller entfernt den Hintergrund von Bildern per KI (U2Net) – und das **komplett im
Browser** (WebAssembly/ONNX). Es gibt keinen Server: Deine Bilder verlassen dein Gerät nie.

## Features

- Bild per Drag & Drop oder Dateiauswahl laden
- KI-Hintergrundentfernung direkt im Browser – Modell (schnell/Qualität) und Recheneinheit (GPU/CPU) wählbar
- Vorher/Nachher-Vorschau mit Transparenz-Schachbrett
- Live-Anpassungen am Ergebnis: Hintergrundfarbe (inkl. Farbwähler), Zielgröße, Dateiformat (PNG/WebP/JPEG) und Qualität
- Größenanzeige und Dateigröße vor dem Download
- Kein Upload, keine Registrierung, keine Cookies, kostenlos

## Lokal starten

Node.js 18+ erforderlich.

```bash
npm install
npm run build
npx serve dist
```

Danach http://localhost:3000 im Browser öffnen.

> Beim ersten Einsatz lädt der Browser das KI-Modell einmalig aus dem Netz (~45 MB beim
> schnellen, ~90 MB beim Qualitäts-Modell) und speichert es im Cache. Danach funktioniert
> die App auch offline.

## Netlify (kostenlos) hosten

**Variante A – per Git (empfohlen, automatische Updates):**
1. Dieses Repo auf [netlify.com](https://app.netlify.com) importieren („Add new site → Import an existing project“)
2. Netlify erkennt `netlify.toml` automatisch (Build: `npm run build`, Verzeichnis: `dist`)

**Variante B – ohne Git (Drag & Drop):**
1. Lokal `npm run build` ausführen
2. Auf [app.netlify.com/drop](https://app.netlify.com/drop) den Ordner `dist/` hineinziehen

## Projektstruktur

```
public/index.html   – Oberfläche (Landingpage + Werkzeug)
src/main.js         – Logik: Upload, KI-Aufruf, Live-Anpassung, Export
src/style.css       – Design (Fraunces + Inter, helle Papier-Optik)
build.mjs           – esbuild-Bundle nach dist/
netlify.toml        – Netlify-Build-Konfiguration
```

## Technik

- [`@imgly/background-removal`](https://www.npmjs.com/package/@imgly/background-removal) (U2Net via ONNX Runtime Web)
- WASM + Modell werden zur Laufzeit vom offiziellen CDN geladen und vom Browser gecacht
- Optional WebGPU-Beschleunigung, Fallback auf CPU
- Bundling mit esbuild, kein Framework

---

Entwicklung mit [Mistral AI](https://mistral.ai) unterstützt – europäische KI aus Paris.
