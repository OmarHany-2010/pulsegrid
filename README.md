# Pulsegrid — The Daily Signal Puzzle

Pulsegrid is an original daily game prototype built for Meltdown Hacks. Each day, the board generates a fresh deterministic relay layout. Rotate the tiles clockwise to route the cyan signal from `IN` to the coral `OUT` receiver in as few turns as possible.

## Play the loop

1. Read the board state: cyan is the source, coral is the receiver, and each tile is a relay fragment.
2. Click or tap a relay to rotate it clockwise.
3. Follow the lit path and keep rotating until the receiver locks.
4. Share the result, protect the streak, and come back for tomorrow's grid.

There is one puzzle per UTC day. The board is seeded client-side from the day of year, so the same challenge is reproducible without accounts, a server, or a database.

## Run locally

This prototype is deliberately dependency-light. Serve the project directory with any static server:

```bash
python3 -m http.server 3000
```

Then open <http://localhost:3000>.

The entry point is `index.html`; the game engine and interaction layer are in `app.js`; the visual system is in `style.css`.

## Interaction polish

The landing page includes the requested details: a magnetic CTA treatment, cursor spotlight, custom cursor, tilt cards, scroll reveals, sticky frosted-glass navigation, hover feedback, an About dropdown, smooth scrolling, responsive behavior, and an accessible mobile menu. The puzzle itself supports mouse, touch, keyboard focus, local streak persistence, reset, and clipboard share feedback.

## Judging criteria mapping

- **Gameplay and daily loop:** a short route-finding puzzle with one daily seed, streaks, shareable results, and instant connection feedback.
- **Originality:** signal routing through hand-authored relay patterns rather than a clone of a word or grouping format.
- **Execution:** client-side deterministic generation, no login wall, no network dependency for gameplay, and a simple static build.
- **Design and usability:** tutorial-like copy, clear source/receiver color language, responsive board, progressive feedback, and generous keyboard labels.

## License

This prototype is intended as Omar Hany's Meltdown Hacks submission.
