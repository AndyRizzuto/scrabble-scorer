# Several words in one play, and a ? for what to say

Approved in conversation on 2026-12-30.

**Why:** one Scrabble play often makes two or three words, but the app only reads the first and silently ignores the rest. The phrases it understands are also hard to discover.

## Several words
- A plus separates words, typed (`dogs(x2) + sat`) or spoken ("play dogs, plus sat"). Accept both "plus" and "+", since dictation may write either. PLUS by itself is still a word.
- Added 2026-12-31: "and" separates words too, except inside a bonus ("D and S are double letters"). With no word after it, as in "dogs plus", PLUS or AND is itself being played.
- A **+ Word** button adds the plus to the box and puts the cursor back in it.
- Each word gets a row: tiles, Word ×N and, with several words, its own points. Tapping changes that row only.
- One answer for the play: Yes and the total only if every word is good. Otherwise name each missing word, with Merriam-Webster and Allow for it, and show no total.
- The +50 for seven tiles counts once per play.
- Bonuses are marked in each word. The app can't see the board, so it doesn't guess which letter is shared.
- With one word, the screen stays as it was, apart from the new buttons.

## The ? button
- Sits next to Clear and opens a panel over the screen listing phrases to say and shorthand to type.
- Opening and closing it leaves the play untouched.
- Every listed example is tested against the parser.
- The empty screen keeps "Is it a word?" and one example.

## Not included
Running totals, or anything carried from one play to the next.

## Approaches
- **A plus in the one box (picked):** works in a single dictation and needs no new screens.
- **A box per word:** more tapping, and dictation restarts for each word.
- **"and" or a space between words:** ("and" was added later, see above) clashes with "D and S are double letters" and "Q I".
