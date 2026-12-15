# Freisteller – Hintergrund-Entferner im Browser

[English](README.en.md) · **Deutsch**

![Freisteller – Hintergrund entfernen, ohne Upload](assets/readme-banner.png)

**Version 1.5.0**

Freisteller schneidet den Hintergrund aus Bildern – mit dem ISNet-Modell, das komplett im Browser rechnet. Kein Upload, kein Konto, kein Tracking: Deine Bilder verlassen dein Gerät nie.

---

## Funktionen

- **KI im Browser**: ISNet-Modell per WebAssembly/ONNX, wahlweise mit WebGPU-Beschleunigung
- **Drei Modellgrößen**: klein (44 MB), mittel (88 MB), groß (176 MB)
- **Pinselkorrekturen**: falsch entfernte Stellen zurückholen oder Reste wegmachen, mit weicher Kante
- **Rückgängig und Vor** (Strg+Z / Strg+Shift+Z)
- **Zoom 100–500 %** beim Korrigieren – Mausrad zoomt an der Cursorposition
- **Vorher/Nachher-Vergleich**: Schieberegler legt das Original über den Freisteller
- **Stapelverarbeitung**: mehrere Bilder auf einmal, einzeln oder gesammelt speichern
- **Hintergrund ersetzen**: dahinter eine Farbe, **Bokeh** (weichgezeichnetes Original) oder ein **eigenes Bild** einsetzen
- **Kantenweiche**: harte Schnittkanten auf weiche Übergänge federern
- **Live-Anpassungen** ohne erneuten Modelllauf: Hintergrund, Kantenweiche, Zielgröße, PNG/WebP/JPEG, Qualität
- **Installierbar (PWA)**: als App auf Startbildschirm oder Desktop, mit **Teilen-Ziel** („Teilen → Freisteller“ unter Android)
- **Ergebnis kopieren** (Zwischenablage) oder als Datei speichern
- **Tastenkürzel** mit eingebauter Übersicht (`?`)
- **Offline-fähig** per Service Worker: nach dem ersten Lauf braucht es keine Verbindung mehr
- **Drag & Drop auf der ganzen Seite**, Dateiauswahl oder Einfügen mit Strg+V
- Transparenz wird als **Schachbrettmuster** innerhalb der Bildgrenzen gezeigt – wie in der exportierten Datei
- Keine Cloud, keine Cookies, keine Telemetrie – alles lokal

---

## Changelog

**1.5.0**
- **Hintergrund ersetzen**: Farbe, Bokeh (weichgezeichnetes Original) oder eigenes Bild hinter das Motiv legen – alles weiter ohne Modelllauf
- **Kantenweiche**: Federungs-Regler für weiche Übergänge an der Schnittkante
- **PWA**: Installierbar als App (Manifest, Icons); unter Android landet geteilte Bilder direkt in Freisteller (Web Share Target)
- Stapelverarbeitung nutzt jetzt ebenfalls Bokeh und Hintergrund-Einstellungen
- Release-Bild und App-Icon im Schnittbogen-Stil

**1.4.0**
- **Zoom** (100–500 %) beim Korrigieren, Mausrad zoomt an der Cursorposition
- **Vorher/Nachher-Vergleich** per Schieberegler
- **Stapelverarbeitung** für mehrere Bilder mit Einzel- und Sammel-Download
- **Vor** (Strg+Shift+Z) mit eigenem Verlauf
- **Tastenkürzel**: 1/2/3 für die Pinselmodi, `[`/`]` für die Pinselgröße, `?` zeigt die Übersicht
- **Kopieren-Button** für die Zwischenablage
- **Offline-Fähigkeit** per Service Worker – Modell und App bleiben dauerhaft im Cache
- Fix: Der Modell-Fetch wird beim ersten Lauf nicht mehr vom Service Worker angetastet (`Load failed` behoben)
- Mobile-Feinschliff: größerer Standard-Pinsel, größere Trefferflächen

**1.3.0**
- Robuste Fehlerbehandlung: Fehler stoppen den Fortschritt und scrollen zur Meldung
- Modell- und Recheneinheit-Wahl werden während des Laufs gesperrt
- Pinselring-Cursor zeigt die Pinselgröße am Cursor
- Strg+Z, Strg+V-Einfügen und Drop auf der ganzen Seite
- Undo speichert nur die betroffene Maske (weniger RAM)

**1.2.0**
- Redesign **„Der Schnittbogen"**: Schneidematte, Beschnittmarken, Schnittlinien-Animation und fallende Original-Ebene
- Transparenz als Schachbrett innerhalb der Bildgrenzen
- Live-Vorschau beim Pinseln (pro Frame, ohne Kodierung)

**1.1.0**
- Maskierungs-Editor: **Wegmachen** und **Behalten** mit Pinselgröße und weicher Kante
- Rückgängig-Funktion für Pinselstriche
- Verarbeitungseinstellungen: Modellgröße, GPU/CPU, Hintergrundfarbe, Zielgröße, Dateiformat, Qualität
- Live-Anpassung des Ergebnisses ohne erneuten Modelllauf

**1.0.0**
- Erstveröffentlichung

---

## Lokal starten

Node.js 18+ erforderlich.

```bash
npm install
npm run build
npx serve dist
```

Danach http://localhost:3000 im Browser öffnen.

> Beim ersten Einsatz lädt der Browser das gewählte Modell einmalig (44–176 MB). Ein
> Service Worker speichert es dauerhaft – danach funktioniert die App auch offline
> und ohne erneuten Download.

Tests (Playwright, brauchen einen Chromium-Build):

```bash
npm run test:e2e        # Grundablauf: Freistellen, Pinsel, Undo
npm run test:features   # Kürzel, Zoom, Vergleich, Kopieren, Stapel
node e2e-offline.mjs    # Offline-Lauf nach Reload
```

---

## Bedienung

1. **Bild einlegen** – per Drag & Drop, Dateiauswahl oder Strg+V; mehrere Bilder auf einmal möglich
2. **Freistellen** – Modell und Recheneinheit wählen; der Fortschritt zeigt Modell-Laden und Schnitt
3. **Anpassen, speichern** – mit Pinsel und Zoom korrigieren, dahinter Farbe, Bokeh oder ein eigenes Bild legen, Kantenweiche und Format wählen, dann kopieren oder speichern

### Tastenkürzel

| Funktion | Tasten |
|---|---|
| Modus Aus / Wegmachen / Behalten | `1` `2` `3` |
| Pinsel kleiner / größer | `[` `]` |
| Rückgängig / Vor | `Strg+Z` / `Strg+Shift+Z` |
| Bild einfügen | `Strg+V` |
| Malmodus beenden | `Esc` |
| Kürzel-Übersicht | `?` |

---

## Als App installieren

Die Website erkennt dein Gerät und zeigt im Abschnitt „Als App installieren“ die passende
Anleitung – auf unterstützten Browsern erscheint dort auch ein direkter Installieren-Button.
Voraussetzung ist, dass die Seite über HTTPS (z. B. die Netlify-Adresse) geöffnet wird.

| Gerät | So geht’s |
|---|---|
| Windows / Linux – Chrome, Edge | Install-Symbol rechts in der Adressleiste, oder Menü → „Freisteller installieren“ |
| Mac – Chrome, Edge | Menü → „Freisteller installieren“ |
| Android – Chrome | Menü (⋮) → „App installieren“ – danach erscheint Freisteller im Teilen-Menü des Systems |
| iPhone / iPad – Safari | Teilen-Button (Quadrat mit Pfeil) → „Zum Home-Bildschirm“ |
| Firefox | Keine Installation möglich; Freisteller läuft im Tab, inklusive Offline-Fähigkeit |

Die installierte App startet in einem eigenen Fenster ohne Adressleiste und funktioniert
nach dem ersten Modelllauf komplett offline.

---

## Projektstruktur

```
freisteller/
├── public/
│   ├── index.html          Oberfläche (Deutsch)
│   ├── manifest.webmanifest  PWA-Manifest + Teilen-Ziel
│   ├── icons/              App-Icons (192/512)
│   └── sw.js               Service Worker (Offline-Cache)
├── src/
│   ├── main.js             Logik: Modell, Masken, Rendering, Export
│   └── style.css           Design „Der Schnittbogen"
├── tools/
│   ├── banner.html         README-Banner (Vorlage, DE/EN)
│   ├── release-banner.html Release-Bild (Vorlage)
│   └── icon.html           App-Icon (Vorlage)
├── assets/
│   ├── readme-banner.png   Banner Deutsch
│   ├── readme-banner-en.png  Banner Englisch
│   └── release-banner.png  Release-Bild
├── e2e.mjs                 Grundablauf-Test
├── e2e-features.mjs        Feature-Tests
├── e2e-offline.mjs         Offline-Test (Service Worker)
├── build.mjs               esbuild-Bundle nach dist/
└── netlify.toml            Deployment-Konfiguration
```

---

## Technik

| Bestandteil | Umsetzung |
|---|---|
| Modellarchitektur | ISNet (U²-Net-Familie) für Salienz-Segmentierung |
| Modellgrößen | `isnet_quint8` (44 MB) · `isnet_fp16` (88 MB) · `isnet` (176 MB) |
| Laufzeit | ONNX Runtime Web – WebAssembly, optional WebGPU |
| Masken | Vollauflösungs-Canvases, weiche radiale Pinselkante |
| Export | PNG (Transparenz), WebP und JPEG mit Qualitäts- und Zielgrößenwahl |

Beim ersten Lauf lädt der Browser das Modell von `staticimgly.com` und speichert es dauerhaft im Cache.

---

## Datenschutz

- Keine Uploads: Bilder werden ausschließlich im Browser verarbeitet
- Kein Tracking, keine Cookies, keine Analytics, keine Konten
- Einzige externe Anfrage: der einmalige Modell-Download beim ersten Einsatz
- Quellcode vollständig offen und einsehbar

---

## Browser-Kompatibilität

| Browser | Unterstützt |
|---|---|
| Google Chrome (aktuell) | ✅ |
| Microsoft Edge (aktuell) | ✅ |
| Brave / Opera / Vivaldi | ✅ |
| Firefox (aktuell) | ✅ |
| Safari (aktuell, macOS/iOS) | ✅ |

WebGPU ist optional – ohne läuft alles auf der CPU.

---

## Lizenz

MIT License – frei verwendbar, änderbar und verteilbar, siehe [LICENSE](./LICENSE).
