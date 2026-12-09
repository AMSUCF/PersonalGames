# Personal Games: Distant Coding and the Future of Procedural Authorship

A talk in eight tools, by Anastasia Salter. Each section is an authoring tool's own screen, drawn and animated in p5.js: Logo, HyperCard, Flash, Adventure Game Studio, Inform 7, Twine, Bitsy, and agentic coding tools. The narration box is restyled as the place each tool keeps its words. The spoken script lives in the presenter window (press N). These are static files with no build step, ready for GitHub Pages.

## Presenting
| Key | Action |
|---|---|
| → ↓ Space PageDown Enter, or click, tap or swipe | next |
| ← ↑ PageUp Backspace | back |
| Home / End | first / last |
| F | fullscreen |
| B or . | blackout (any key returns) |
| P | autoplay through the whole talk |
| N | presenter window: notes, next scene, pace clock (keys there drive the deck) |
| D | debug overlay |

Add `#12` to the URL to open at scene 12. Click things in the rooms: some of them talk back.

## Running locally
```
python3 -m http.server 8000
```
Then open http://localhost:8000. Opening `index.html` directly also works, except for embedded pages.

## Publishing on GitHub Pages
Put these files at the root of a repo (or in a subfolder of a repo that already uses Pages). Then go to Settings → Pages → Deploy from a branch → `main` / root. File names are case-sensitive on Pages.

## Editing
- `js/deck.js`: the scenes (text, images, narration, which room)
- `js/rooms.js`, `js/rooms2.js`: the rooms (one per tool), drawn with p5
- `js/characters.js`: the guide and other characters, as pixel maps
- `css/theme.css`: colors, fonts, frames
- `js/engine.js`, `world.js`, `sprite.js`, `pixel.js`: the engine. You shouldn't need to touch these

Built with [p5.js](https://p5js.org) (LGPL-2.1), Press Start 2P, VT323, Silkscreen and Pixelify Sans (SIL Open Font License).
