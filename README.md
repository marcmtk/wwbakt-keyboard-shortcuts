# wwbakt-keyboard-shortcuts
A thin JavaScript layer, installed as a bookmarklet, that adds keyboard shortcuts to the wwBakt LIMS.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| Alt+C | Kopiér CPR-nummer |
| Alt+1 | Problemliste |
| Alt+2 | Obsliste |
| Shift+Alt+2 | Skift Labafdeling Blod/Andet |
| Alt+T | Tag prøve på Obsliste / signér notat / godkend grønt skema |
| Shift+Alt+T | Skift gemte initialer |
| Alt+X | Fjern markerede |
| Alt+P | Find patient fane |
| Alt+A | Egen patientliste (dagens patienter) |
| Alt+J / Alt+N | EPN fane |
| Alt+W | Nyt notat |
| Shift+Alt+W | Nyt grønt skema |
| Alt+Q | Skift patientliste (Problem/Afsluttet) |
| Alt+S | Vis labsvar fane |
| Alt+M | MiBa |
| Alt+H | Hurtighjælp |
| AltGr+H | Alle genveje og import af navneliste |
| Esc | Luk hjælp |

In lists and trees, the arrow keys move between items and Enter opens the selected one.

## Installation
1. Create a bookmark. The page it points to doesn't matter.
2. Open `lims-keyboard-layer-bookmarklet.js` and copy the whole line.
3. Edit the bookmark, paste the line into the URL field and give it a name, e.g. ⌨️ wwBakt ⌨️.

## Use
Click the bookmarklet after logging in to wwBakt. A short notice confirms the layer is loaded. Press Alt+H for quick help.

## Build
Edit `lims-keyboard-layer.js`, then run:

```sh
node build-bookmarklet.mjs
```
