# Freisteller

**Ein lokales Werkzeug. Gebaut von [DerRuhige](https://github.com/DerRuhige) mit Unterstützung von [Mistral AI](https://mistral.ai) – Made in Europe.**

Freisteller entfernt den Hintergrund von Bildern mit dem U2Net-Modell (ISNet) – und rechnet
komplett im Browser (WebAssembly/ONNX). Es gibt keinen Server: Deine Bilder verlassen dein
Gerät nie.

## Features

- Bild per Drag & Drop oder Dateiauswahl laden
- Drei Modellgrößen wählbar: klein (44 MB), mittel (88 MB), groß (176 MB)
- Recheneinheit wählbar: WebGPU (beschleunigt) oder CPU (läuft überall)
- Vorher/Nachher-Vorschau mit Transparenz-Schachbrett
- Maskierungs-Editor: falsch entfernte Stellen zurückholen oder Reste wegmachen (Pinsel mit Größe, weicher Kante, Rückgängig)
- Live-Anpassungen am Ergebnis ohne erneuten Modelllauf: Hintergrundfarbe, Zielgröße, Dateiformat (PNG/WebP/JPEG), Qualität
- Größen- und Dateigrößenanzeige vor dem Download
- Kein Upload, keine Cookies, kein Tracking, kein Konto, kostenlos

## Lokal starten

Node.js 18+ erforderlich.

```bash
npm install
npm run build
npx serve dist
```

Danach http://localhost:3000 im Browser öffnen.

> Beim ersten Einsatz lädt der Browser das gewählte Modell einmalig (44–176 MB) und
> speichert es im Cache. Danach funktioniert die App auch offline.

## Netlify (kostenlos) hosten

**Variante A – per Git (empfohlen, automatische Updates):**
1. Dieses Repo auf [netlify.com](https://app.netlify.com) importieren („Add new site → Import an existing project“)
2. Als Build-Befehl `npm run build` und als Veröffentlichungsordner `dist` angeben

**Variante B – ohne Git (Drag & Drop):**
1. Lokal `npm run build` ausführen
2. Auf [app.netlify.com/drop](https://app.netlify.com/drop) den Ordner `dist/` hineinziehen

## Projektstruktur

```
public/index.html   – Oberfläche (Landingpage + Werkzeug)
src/main.js         – Logik: Upload, KI-Aufruf, Live-Anpassung, Export
src/style.css       – Design (Space Grotesk + IBM Plex Mono, Werkzeug-Optik)
build.mjs           – esbuild-Bundle nach dist/
netlify.toml        – Netlify-Build-Konfiguration
```

## Technik

- [`@imgly/background-removal`](https://www.npmjs.com/package/@imgly/background-removal): ISNet-Modelle (`isnet_quint8` 44 MB, `isnet_fp16` 88 MB, `isnet` 176 MB) via ONNX Runtime Web
- WASM + Modell werden zur Laufzeit vom offiziellen CDN geladen und vom Browser gecacht
- Optional WebGPU-Beschleunigung, Fallback auf CPU
- Bundling mit esbuild, kein Framework

---

Entwicklung mit [Mistral AI](https://mistral.ai) unterstützt – europäische KI aus Paris.
