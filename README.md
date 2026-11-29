# Hintergrund entfernen – lokale Web-App

Entfernt den Hintergrund von Bildern per KI (U2Net). Die Verarbeitung läuft **komplett im Browser**
(WebAssembly/ONNX) – es gibt keinen Server, deine Bilder verlassen dein Gerät nicht.

## Features

- Bild per Drag & Drop oder Dateiauswahl laden
- KI-Hintergrundentfernung direkt im Browser (Modell: schnell oder Qualität)
- Vorher/Nachher-Vorschau mit Transparenz-Schachbrett
- Export als PNG mit transparentem Hintergrund oder frei wählbarer Hintergrundfarbe
- Kein Upload, keine Registrierung, keine Kosten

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
1. Repo zu GitHub pushen
2. Auf [netlify.com](https://app.netlify.com) „Add new site → Import an existing project“
3. Repo auswählen – Netlify erkennt `netlify.toml` (Build: `npm run build`, Verzeichnis: `dist`) automatisch

**Variante B – ohne Git (Drag & Drop):**
1. Lokal `npm run build` ausführen
2. Auf [app.netlify.com/drop](https://app.netlify.com/drop) den Ordner `dist/` hineinziehen

## Projektstruktur

```
public/index.html   – Oberfläche (statisch)
src/main.js         – Logik: Upload, KI-Aufruf, Export
src/style.css       – Styling
build.mjs           – esbuild-Bundle nach dist/
netlify.toml        – Netlify-Build-Konfiguration
```

## Technik

- [`@imgly/background-removal`](https://www.npmjs.com/package/@imgly/background-removal) (U2Net via ONNX Runtime Web)
- WASM + Modell werden zur Laufzeit vom offiziellen CDN geladen und vom Browser gecacht
- Bundling mit esbuild, kein Framework
