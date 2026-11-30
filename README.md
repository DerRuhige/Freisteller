# Freisteller

**Ein lokales Werkzeug. Gebaut von [DerRuhige](https://github.com/DerRuhige) mit Unterstützung von [Mistral AI](https://mistral.ai) – Made in Europe.**

Freisteller entfernt den Hintergrund von Bildern mit dem U2Net-Modell (ISNet) – und rechnet
komplett im Browser (WebAssembly/ONNX). Es gibt keinen Server: Deine Bilder verlassen dein
Gerät nie.

## Features

- Bild per Drag & Drop (auf der ganzen Seite), Dateiauswahl oder Einfügen mit Strg+V laden
- Pinselring zeigt die Pinselgröße am Cursor, Strg+Z macht Pinselstriche rückgängig
- Drei Modellgrößen wählbar: klein (44 MB), mittel (88 MB), groß (176 MB)
- Recheneinheit wählbar: WebGPU (beschleunigt) oder CPU (läuft überall)
- Vorher/Nachher-Vorschau – Transparenz wird als Schachbrettmuster innerhalb der Bildgrenzen gezeigt, wie in der exportierten Datei
- Nach dem Freistellen zeichnet sich die Schnittlinie, und die Original-Ebene fällt vom Bogen (bei reduzierter Bewegung wird hart geschnitten)
- Beim Korrigieren mit dem Pinsel liegt das Original gedimmt unter dem Freisteller, und die Vorschau aktualisiert sich live während des Malens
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

## Projektstruktur

```
public/index.html   – Oberfläche (Landingpage + Werkzeug)
src/main.js         – Logik: Upload, KI-Aufruf, Live-Anpassung, Export
src/style.css       – Design (Overpass, Konzept „Der Schnittbogen“: Bogen auf der Schneidematte, Titelblock, Schnittlinie)
build.mjs           – esbuild-Bundle nach dist/
```

## Technik

- [`@imgly/background-removal`](https://www.npmjs.com/package/@imgly/background-removal): ISNet-Modelle (`isnet_quint8` 44 MB, `isnet_fp16` 88 MB, `isnet` 176 MB) via ONNX Runtime Web
- WASM + Modell werden zur Laufzeit vom offiziellen CDN geladen und vom Browser gecacht
- Optional WebGPU-Beschleunigung, Fallback auf CPU
- Bundling mit esbuild, kein Framework

---

Entwicklung mit [Mistral AI](https://mistral.ai) unterstützt – europäische KI aus Paris.
