# DESIGN.md

> Jeder Agent und jede neue Seite liest diese Datei zuerst. Nichts geht live, was ihr widerspricht.

## Konzept

**Ein Satz:** Die Seite ist ein Schnittbogen auf der Schneidematte der Druckvorstufe – das Bild wird eingelegt, die Schere schneidet den Hintergrund aus, und das Motiv bleibt als Freisteller auf dem Bogen liegen.

**Verbotener Default (was wir NICHT bauen):** Ein dunkles SaaS-Hero mit Gradient-Blob, drei Feature-Karten mit Icons, Nummern-Kapiteln (01/02/03), ↗-Pfeilen, Schachbrett-Transparenz-Muster und Space Grotesk. Kein „Alles-ist-Karte"-Layout, keine Glow-Effekte, kein zentrierter Call-to-Action mit runden Buttons.

**Prinzipien:**
1. Transparenz wird innerhalb der Bildgrenzen als Schachbrettmuster gezeigt (das universelle Zeichen für „durchsichtig“); die grüne Schneidematte bleibt das Material der Seite (Hintergrund), nicht der Vorschau.
2. Ein Werkzeug pro Bogen: Jede Sektion ist ein Bogen (Papierschnitt) mit Beschnittmarken; Linien gehören nur in den Titelblock und die Schnittlinie.
3. Alles hat Zahlen wie in einer technischen Zeichnung: Modellgrößen, Blattnummer, Datum, Maße – tabellarisch, präzise, ohne Marketing-Glanzeffekte.

## Signatur-Moment

Nach dem KI-Lauf zeichnet sich eine gestrichelte Schnittlinie um das Motiv (~0,5 s), dann kippt die Original-Ebene nach unten aus dem Rahmen und legt sich wie ein ausgeschnittenes Blatt an den Bogen – der Freisteller bleibt auf dem Bogen liegen.

## Farbe (nach Material und Rolle)

| Token | Hex | Rolle | Material-Referenz |
|---|---|---|---|
| `--matte` | `#355e4b` | dominantes Feld (Body) | grüne Schneidematte der Druckvorstufe, mit Raster |
| `--bogen` | `#faf9f6` | Papierfläche | Mattpapier 250 g/m² |
| `--grafit` | `#24241e` | Text auf Bogen | Graphitstift |
| `--schnitt` | `#d64530` | Signatur / Aktion | Marker der Beschriftungsebene |
| `--markierung` | `#f0efe8` | sekundäre Fläche (Zellen, Felder) | Titelblock auf Bogen |

Kontrast geprüft: Fließtext auf Bogen ≥ 4.5:1, UI-Elemente ≥ 3:1.

## Typografie

| Rolle | Face | Warum (Fachsprache) | Größen / Gewichte |
|---|---|---|---|
| Titel | Overpass | Rahmenbeschriftung technischer Zeichnungen / Kartenkompasse: groß, breit, nüchtern | clamp(2.4rem, 5.5vw, 4rem) / 800 |
| Text | Overpass | dieselbe Familie – die Zeichnung hat eine einzige Beschriftungsschrift | 17–19 px / 400, Zeilenhöhe 1.55 |
| Zahlen | Overpass | tabular-nums für Titelblock, Messwerte, Tabellen | font-variant-numeric: tabular-nums |

## Form & Fläche

- Radius: 2–3 px überall – Schere schneidet gerade Kanten, ein Papierbogen hat keine abgerundeten Ecken.
- Kanten / Linien: sichtbare Linien nur im Titelblock (Tabelle), an der Schnittlinie (gestrichelt, `--schnitt`) und in Tabellen. Keine Hairline-Rahmen als Deko.
- Material: Matte mit 48-px-Raster (`repeating-linear-gradient`), Bogen als Papierschnitt mit hartem Versatzschatten (`0 2px 0 rgba(0,0,0,.18)`), Beschnittmarken an den Bogenecken.
- Tiefe & Licht: flach; Schatten sind Versatzschatten von Papier, keine Weichzeichner-Glow.

## Layout

- Containerform: Bogen (Papiersektion) auf der Matte; im Fuß sitzt ein schmaler Titelblock (Marke, Credit, Quellcode) – ohne Blatt/Maßstab/Datum. Oben steht nur eine schmale Kopfzeile mit Marke und Navigation.
- Spannungen: Der Titelblock läuft über die volle Bogendicke; die Schnittlinie durchbricht den Bogenrahmen (überragt ihn leicht); die Fall-Ebene des Originals verlässt den Rahmen nach unten.
- Rhythmus: eng innerhalb der Sektionen (8/12/16 px), große Abstände zwischen den Bögen (64–96 px Matte sichtbar).

## Bewegung

- Charakter: Papier-Physik – nichts fade-dingt, Dinge fallen, kippen und werden geschnitten.
- Ablauf: Schnittlinie zeichnet sich (gestrichelte Umrandung, ~0,5 s) → Original-Ebene fällt (`translateY(135%) rotate(9deg)`, ~0,7 s, `cubic-bezier(.3,.7,.4,1)`).
- Dauern: Feedback 120 ms (Button-Press `translateY(1px)`), Übergänge 200–300 ms, Erzählung 1,2 s gesamt.
- Reduced motion: kein Fall, kein Zeichnen – der Schnitt passiert hart und sofort (Klassen werden ohne Übergang gesetzt).

## Copy-Stimme

Sachlich, kurz, werkzeugnah – keine theatralischen Metaphern und keine Markt-Substantive. Beispiele: „Bild einlegen“, „Freistellen“, „Datei speichern“. Nie verwendet: „nahtlos“, „schön“, „freischalten“, „starten“, „loslegen“, „Leistungen“, „die Schere läuft“, „der Hintergrund fällt“. Keine Emojis, keine ↗-Pfeile (Links tragen Namen, keine Pfeile), keine Nummern-Kapitel (01/02/03) – eine nummerierte Arbeitsanweisung („1.“, „2.“, „3.“) ist erlaubt.

## Ausnahmen (bewusste „Tells", die wir behalten)

| Entscheidung | Warum das Konzept sie braucht |
|---|---|
| Grüne Matte als Hintergrundfläche | Das Material selbst: Schneidematte; dient zugleich als Transparenz-Indikator |
| Gestrichelte rote Schnittlinie | Kern des Konzepts – markiert den tatsächlichen Schnitt |
| Schachbrettmuster im Ergebnisrahmen | Universelles Zeichen für Transparenz – die Vorschau soll zeigen, wie die exportierte Datei aussieht |
| Gedimmtes Grau-Original im Malmodus | Zeigt sofort, was der Pinsel wegnimmt oder zurückholt – Werkstatt-Logik statt Deko |
