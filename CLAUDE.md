# CLAUDE.md

SKOREBORED is a referee for family Scrabble games, used on an iPad beside the board. See `README.md` for commands and `docs/roadmap.md` for direction.

## Product rules
- Players keep score on paper because that's part of the fun. Don't add running totals, turns, timers, history or statistics.
- Fast and calm: one screen, no setup, large touch targets, no "no" while someone is still typing.
- It must work offline.
- https://scrabble.merriam.com/ is the final say. Link to it; don't scrape it or copy its words.

## Code
- `main.tsx` renders `src/components/WordChecker.tsx`, the whole screen. `WordRow.tsx` is one word's tiles and `SayHelp.tsx` is the ? panel
- `src/utils/dictionary.ts` loads `public/words.txt`, adds newer words and stores the ones players allow
- `src/utils/parsePlay.ts` turns typed or dictated text into a word and its bonuses. It must set `missed` rather than guess wrongly in silence
- `parsePlays` in the same file splits a play into words at "+" or "plus"
- `src/utils/phrases.ts` has the examples in the ? panel. `parsePlay.test.ts` checks each one, so add new phrases there
- `src/utils/appUpdate.ts` notices new versions. The app reloads itself only when the box has been empty for 2 seconds and the ? panel is closed
- `src/utils/scoring.ts` has letter values and bonus maths
- Tailwind is v3, not v4. `vite.config.ts` sets the GitHub Pages base path and offline caching
- Tests use Vitest and Testing Library, and sit next to the code they cover
