# Personal Games

**Distant Coding and the Future of Procedural Authorship**

Anastasia Salter · University of Central Florida

An **eight-minute** Three.js film for MLA 2027. A pixel heart passes through Logo, HyperCard, Flash, Adventure Game Studio, Inform 7, Twine and Bitsy. The talk asks how a game can carry a creative voice of one and what happens when a coding agent becomes the tool a writer works in.

[Watch the film](https://anastasiasalter.net/PersonalGames/) · [Read on your phone](https://anastasiasalter.net/PersonalGames/notes.html) · [Citations](https://anastasiasalter.net/PersonalGames/#citations)

## Present from a phone

Open **Speaker notes → QR code** on the computer or scan the code on the first page of the PDF. The phone loads only the script and controls. Use **A−** and **A+** to set the text size, then scroll, tap a cue, or step with the arrows. **Chapters** and the timeline let you jump during rehearsal.

For hands-free reading, tap **Start timer** when you start the film. This clock runs independently on the phone. Use **−1s** or **+1s** to adjust the notes if needed. If you pause the film, pause the phone too. The reader requests a screen wake lock while the timer runs on devices that support it. A reload keeps the current cue and pauses the clock.

On a busy projection computer, the browser’s media clock can drift behind the timer. The player temporarily speeds up by 1% for delays over 150 milliseconds or 2% for delays over 650 milliseconds. A pause or cue change restores normal speed. For an interruption longer than four seconds, realign the phone using its timeline. The exported videos retain their original timing.

To revise the script, edit [film/notes.js](film/notes.js). Each entry pairs a start time in seconds with the spoken words. After changes reach GitHub Pages, refresh the same phone link. Regenerate the offline copies and PDF before traveling.

## Present the film

The self-contained **Personal-Games-Cinematic.html** includes the animation, images, typefaces, score and speaker notes. Open it in a modern browser with WebGL 2 and hardware acceleration. To run the source from this directory, use `python3 -m http.server 8000` and open http://localhost:8000. The repository root also works on GitHub Pages.

1. Choose **Speaker notes**, then **Pop out**. Move that window to the laptop display and the film to the projector. All 44 cues follow playback. The highlighted paragraph shows the seconds left to speak it. Click any cue to rehearse from that point.
2. Select the film window and press **F** for fullscreen. Press **Space** to begin, or choose **Play** in the notes window. Fullscreen keeps the opening, remote cue changes and the final frame clear of controls. Move the pointer over the film to bring them back.
3. Present the script live. The audio track holds the existing instrumental score. **M** mutes it.

**Citations** pauses the film and opens the books, quotations, and projects. Select a timestamp to see that moment in the film. A source title opens the related work in a separate tab.

For predictable frame pacing on a projection computer, press **V** and choose the matching eight-minute MP4, or drag the file onto the player. Both the 1080p projection copy and smaller 720p copy play locally and retain the notes, chapter navigation and keyboard controls. Reload the page to return to live Three.js. Either MP4 also plays on its own.

| Key | Action |
|---|---|
| Space or K | Play, pause or replay |
| Left / Right | Seek five seconds |
| Home / End | Beginning / end |
| C | Chapters |
| N | Show or hide notes |
| F | Fullscreen |
| M | Mute or restore the score |
| V | Load the local MP4 |

## Edit the animation

- `film/timeline.js` defines the 480-second clock and 17 chapter boundaries. Each scene evaluates the same movements at a given local time, including when you seek backwards.
- `film/notes.js` holds the script for the presenter, the lightweight phone reader in `notes.html`, and the printable PDF. `film/sources.js` holds the linked citations and source locations.
- `film/books.js` binds the five [book covers from the author’s site](https://anastasiasalter.net/books.html) to animated volumes in the opening, Flash and Twine sequences. The jacket art in `images/books/` is credited to the corresponding publications in Citations.
- `film/studio.js` overlaps the outgoing and incoming cameras. `optics.js` handles the transitions, glow and grain. `radiance.js` draws the moving trails and particle fields.
- `home.js`, `early.js`, `middle.js` and `late.js` take the viewer through the first seven tools. `constellations.js` turns their forms into the waiting prompt.
- `prompt.js`, `typewater.js`, `sea.js`, `coral.js` and `distant.js` illustrate the agent loop, ocean chase and collision test. They share the ship and envelope geometry in `vessel.js`.
- `defaults.js` turns repeated websites into the birthday hat. `personal.js` uses the three original game images to enter animated interpretations of Rue Saint-Paul, the underwater inbox and Marginalia’s shop.
- `archive.js` and `enamel.js` rebuild the Flash star. `critical.js` and `woodtype.js` stage the closing verbs before the return to the opening machine.

## Export and check

Run the following commands from the repository root. The one-file HTML needs Python 3. Notes, testing and video export use Node, Playwright and Chromium. The video tools also require FFmpeg and FFprobe. Set `CHROMIUM` if your executable differs from `/usr/bin/chromium`. For a different HTTP server, set `URL` to the server root including the trailing slash.

```sh
python3 tools/offline.py Personal-Games-Cinematic.html Phone-Notes.html
node tools/notes.cjs Speaker-Notes.pdf
node tools/check-reader.cjs Phone-Notes.html
```

With the HTTP server running, export the animation at 1920 × 1080 and 24 fps. The default render contains 11,520 frames. The assembly step adds chapters and the original `film/score.m4a` once. It also accepts multiple adjacent silent reels in chronological order.

```sh
SILENT=1 node tools/render.cjs 0 480 picture.mp4
node tools/assemble.cjs Personal-Games-Cinematic.mp4 picture.mp4
node tools/check.cjs Personal-Games-Cinematic.html Personal-Games-Cinematic.mp4
```

You can check the HTML alone by omitting the MP4 argument. The checks block additional network requests, visit every chapter and exercise the presenter window, citations, QR code, keyboard controls and replay. The reader checks exercise portrait and landscape layouts, timer changes and reloading an edited script. Set `SHOTS` to a directory to save review frames. Use `WIDTH` and `FPS` for lower-resolution draft renders.

For a smaller 720p copy of a finished film, preserve the frame rate, chapters and audio track when scaling the picture.

```sh
ffmpeg -n -i Personal-Games-Cinematic.mp4 -map 0:v:0 -map 0:a:0 -map_chapters 0 \
  -vf scale=1280:720:flags=lanczos -c:v libx264 -tune animation -crf 22 -g 48 \
  -maxrate 7000k -bufsize 14M -pix_fmt yuv420p -c:a copy -movflags +faststart Personal-Games-Web.mp4
```

The film uses Three.js r170 (MIT) and the bundled typefaces under the SIL Open Font License.

## Original slide deck

Open [deck.html](deck.html) for the original p5.js presentation. Its controls and editing workflow are below.

### Presenting the slides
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

### Editing the slides
- `js/deck.js`: the scenes (text, images, narration, which room)
- `js/rooms.js`, `js/rooms2.js`: the rooms (one per tool), drawn with p5
- `js/characters.js`: the guide and other characters, as pixel maps
- `css/theme.css`: colors, fonts, frames
- `js/engine.js`, `world.js`, `sprite.js`, `pixel.js`: the engine. You shouldn't need to touch these

Built with [p5.js](https://p5js.org) (LGPL-2.1), Press Start 2P, VT323, Silkscreen and Pixelify Sans (SIL Open Font License).
