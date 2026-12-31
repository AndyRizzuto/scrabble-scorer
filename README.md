# SKOREBORED

A referee that sits beside the Scrabble board. Type a word, or say "Play dog, D is double letter" using the keyboard's microphone, and it says whether it's playable and what it's worth. Checking words works offline. Score is kept on paper, on purpose.

- **Live app:** https://andyrizzuto.github.io/scrabble-scorer/ (on an iPad: Safari, Share, Add to Home Screen)
- **Shorthand:** `wo(x3)rd(x2)` is a triple O and a double D. `word x3` is a triple word. `(x0)` marks a blank. Brackets are optional: `wox3rdx2`
- **Several words in one play:** `dogs + sat`, or say "Play dogs and sat" or "Play dogs, plus sat". The ? button lists what you can say
- **Final say:** the official dictionary is https://scrabble.merriam.com/. Every answer links to it.
- **Built with** React, TypeScript, Vite and Tailwind CSS

## Word list
`public/words.txt` is ENABLE, a public-domain list of about 173,000 words. It's older than the official dictionary, so `src/utils/dictionary.ts` adds some newer words. Don't copy in words from Merriam-Webster or NASPA lists, which are copyrighted.

## Development
- `npm run dev` starts the app
- `npm test` runs the tests
- `npm run build` builds it; merging to `main` deploys it

See [docs/roadmap.md](docs/roadmap.md) for what's next.
