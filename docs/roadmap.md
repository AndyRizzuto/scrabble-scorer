# Roadmap

**Goal:** a referee beside the board for games with Mom. Is it a word, and what's it worth? Score stays on paper.

## 1. Word checker
- [x] Instant answer from a built-in word list, offline
- [x] One tap to Merriam-Webster for the final say
- [x] Allow a word the list is missing, and undo it
- [ ] Try it in a real game

## 2. Points for a play
- [x] Bonus squares, blanks and words longer than 7 letters
- [x] A +50 button for using all seven tiles (a 7-letter word isn't always a bingo)
- [x] Typed shorthand: `wo(x3)rd(x2)` for letters, `word x3` for the word
- [x] Add up several words made in one play: `dogs + sat`, or say "plus" or "and"

## 3. Say the play
- [x] Understand "play dog, D is double letter"
- [x] Use the iPad keyboard's microphone; web speech is unreliable in home-screen apps
- [x] Always show the result as tiles that can be tapped to fix
- [x] A ? button that lists what to say
- [ ] Try it with real voices on the iPad, and add the phrases it gets wrong to `parsePlay.test.ts`

## 4. Camera, only if voice isn't enough
- [ ] Try it on real board photos before building any screens
- [ ] Needs a paid API key, which must never ship in this public site

## Not planned
Running totals, turns, timers, game history, win counts and streaks. The full scorekeeper is in git history before the word checker.
