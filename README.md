# DAWnBass

A drum & bass and jungle DAW that runs in the browser, on a PC or a phone, with no install. Built for beginners who want to make their first two-step and for producers who want a fast break-chopping sketchpad, with built-in tutorials on how DnB is put together and the theory behind it.

## What it does

- **Beat** step sequencer at 160–180 BPM (or anything from 60 to 220): 16th-note grid, 1/2/4-bar patterns, ghost notes via velocity, swing, per-track volume, pan, pitch, decay, low-pass, reverb and delay sends.
- **Chop** a break: a waveform view cut into 8/16/32 slices, pads to audition slices, then paint slices into the lane in any order, reversed, stuttered. A one-tap "Straight" lays the break out as recorded; "Shuffle" gives you a random jungle chop to react to.
- **Bass** synths: Sub (sine), Reese (detuned saws through a filter and drive), Wobble (Reese with a filter LFO) and Hoover. A piano roll with key/scale highlighting, ties for long notes and glide.
- **FX** track type for transitions: risers and downlifters whose length follows the tempo (1 to 8 bars), impacts, sub drops and reverse crashes, all synthesized live.
- **Sidechain ducking**: any track can dip whenever another track hits, with amount and release controls. The sub is ducked by the kick in every template.
- **Ratchets**: a Roll edit mode makes any step fire 2, 3 or 4 times for snare rolls and hat stutters. Break slices can also be pitched per step.
- **Mix**: faders, pans, sends, a shared reverb and tempo-synced delay, and a master limiter with a level meter.
- **Song**: chain patterns into an arrangement and play it as one tune.
- **Samples**: drag-and-drop or pick audio files to import your own breaks and one-shots. Set a loop's BPM and the chopper re-pitches it to the project tempo. Samples persist in your browser (IndexedDB).
- **Learn**: ten interactive lessons, from "what is drum & bass" through the two-step, ghost notes and swing, the history and chopping of the Amen break, sub and Reese bass, music theory for DnB, DJ-friendly arrangement, the subgenres, mixing and sampling. Lessons load examples straight into the sequencer as you read.
- **Templates** for two-step, Amen jungle, liquid, neurofunk, half-time, jump-up and rollers.
- **Export** the song or a looped pattern to a 16-bit WAV, and save/load projects as JSON. Work is autosaved locally. Undo/redo throughout.
- **Share by link**: the whole project compresses into a URL (about 1 to 3 kB) that opens directly in anyone's browser. Imported samples don't travel with it.

## The sounds

No recordings ship with the app. The drum kit (kicks, snares, hats, ride, crash, toms, clap, rim, shaker, cowbell) is synthesized at load time with the Web Audio API and rendered into buffers, so it behaves like samples: pitchable, choppable, reversible.

Eight two-bar breakbeats are built from that kit at load and appear in the chopper's source list and the Samples view: Amen Homage, Think Homage, Apache Homage, Funky Drummer Homage, Cowbell Jam (a bell on every beat), Hot Pants Homage, Shaker Strut and Clean Two-Step. They are original recreations in the spirit of the classics. The real Amen break is a 1969 recording by The Winstons and is copyrighted, so it is not included; if you own a copy, import it in the Samples view and set its BPM.

## Run it

```bash
npm install
npm run dev        # local dev server, also reachable from your phone on the same Wi-Fi
npm test           # unit tests (vitest)
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Audio needs a tap or click first on phones; the first touch anywhere unlocks it.

### Deploy

`.github/workflows/deploy.yml` builds, tests and publishes `dist/` to GitHub Pages on every push to `main`. Enable Pages (Settings → Pages → Source: GitHub Actions) once and the app gets a public URL you can open on a phone and add to the home screen.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Play / stop |
| Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z or Y | Undo / redo |
| 1–7 | Switch view |

## Project layout

```
src/
  audio/      Web Audio engine: drum synthesis, break renderer, bass synths, send FX,
              mixer graph, look-ahead scheduler, offline WAV export, IndexedDB sample store
  model/      Project data, templates, pattern utilities, persistence
  ui/         Views (beat, chop, bass, mix, song, samples, learn) and DOM helpers
  tutorials/  Lesson content
  types.ts    The data model shared by everything
tests/        Vitest unit tests
```

No UI framework and no runtime dependencies: the whole app is about 40 kB gzipped.
