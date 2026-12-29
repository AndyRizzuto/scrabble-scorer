// Turns typed or dictated text such as "Play dog, D is double letter" into a play.

export interface Play {
  word: string;
  letterMultipliers: number[]; // one per letter: 1, 2 or 3, or 0 for a blank tile
  wordMultiplier: number;
  bingo: boolean; // used all seven tiles
  missed: boolean; // heard a bonus but couldn't tell which letter it was for
}

const set = (words: string) => new Set(words.split(' '));

// Words people say before the word itself
const LEAD_INS = set('play played plays playing check spell is the word i im ive okay ok um uh so');
// Words that can follow the word, so "play is double..." is about PLAY
const AFTER_WORD = set('is on gets has with using double doubled triple blank');
const LINKS = set('is are on gets has');
const FILLER_BEFORE = set('is are on gets has a an the with and');
const FILLER_AFTER = set('score tile square for on the');
const ORDINALS: Record<string, number> = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4, last: -1 };
const MULTIPLIERS: Record<string, number> = { double: 2, doubled: 2, triple: 3 };

// Dictation often writes a spoken letter as a word
const LETTER_SOUNDS: Record<string, string> = {
  ay: 'a', bee: 'b', be: 'b', see: 'c', sea: 'c', dee: 'd', de: 'd', ef: 'f', eff: 'f', gee: 'g', aitch: 'h', eye: 'i',
  jay: 'j', kay: 'k', okay: 'k', el: 'l', ell: 'l', em: 'm', en: 'n', oh: 'o', pea: 'p', pee: 'p', cue: 'q',
  queue: 'q', are: 'r', ar: 'r', ess: 's', tea: 't', tee: 't', you: 'u', vee: 'v', ex: 'x', why: 'y', zee: 'z', zed: 'z'
};

const toLetter = (token = '') => (/^[a-z]$/.test(token) ? token : LETTER_SOUNDS[token]);

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/[^a-z0-9\s,]/g, '')
    .replace(/\bdouble (u|you)\b/g, 'w')
    .replace(/,/g, ' , ')
    .split(/\s+/)
    .filter(Boolean);

// How many letters are spelled out from `start`, as in "Q I"
const spelledLength = (tokens: string[], start: number) => {
  let end = start;
  while (/^[a-z]$/.test(tokens[end] ?? '')) end++;
  // In "Q I, Q is double" said without a pause, the last Q starts the bonus
  const startsBonus =
    LINKS.has(tokens[end]) || (tokens[end] in MULTIPLIERS && tokens.slice(start, end - 1).includes(tokens[end - 1]));
  return end - start > 2 && startsBonus ? end - start - 1 : end - start;
};

const findWord = (tokens: string[]) => {
  const comma = tokens.indexOf(',');
  const phrase = comma < 0 ? tokens : tokens.slice(0, comma);
  const startsWord = (i: number) =>
    spelledLength(phrase, i) >= 2 ||
    (phrase[i]?.length > 1 && (!AFTER_WORD.has(phrase[i]) || i === phrase.length - 1));

  let start = 0;
  while (LEAD_INS.has(phrase[start]) && startsWord(start + 1)) start++;
  const length = Math.max(1, spelledLength(phrase, start));
  return { word: phrase.slice(start, start + length).join('').replace(/[^a-z]/g, ''), end: start + length };
};

export const parsePlay = (text: string): Play => {
  const tokens = tokenize(text);
  while (tokens[0] === ',') tokens.shift();
  const { word, end } = findWord(tokens);
  const rest = tokens.slice(end).filter(token => token !== ',');

  const letterMultipliers = new Array(word.length).fill(1);
  let wordMultiplier = 1;
  let missed = false;
  const usedTokens = new Set<number>();
  const usedLetters = new Set<number>();

  // Which letter of the word the token at `at` refers to, or -1
  const letterIndex = (at: number) => {
    if (usedTokens.has(at)) return -1;
    const ordinal = ORDINALS[rest[at - 1]];
    if (rest[at] === 'letter') {
      if (ordinal === undefined) return -1;
      return ordinal < 0 ? word.length - 1 : ordinal < word.length ? ordinal : -1;
    }
    const letter = toLetter(rest[at]);
    const places = [...word].flatMap((l, i) => (l === letter ? [i] : []));
    if (ordinal !== undefined) return places.at(ordinal) ?? -1;
    return places.find(i => !usedLetters.has(i)) ?? places[0] ?? -1;
  };

  const place = (keyword: number, after: number, multiplier: number) => {
    // "D is on a double letter": look back past the filler. In "A is" and
    // "are is" those are the letters A and R, not filler.
    const isLetterHere = (at: number) => /^(a|are)$/.test(rest[at]) && LINKS.has(rest[at + 1]);
    let before = keyword - 1;
    while (FILLER_BEFORE.has(rest[before]) && !isLetterHere(before)) before--;
    // "double letter on the D": look ahead, but not into the next bonus
    while (FILLER_AFTER.has(rest[after])) after++;

    const take = (at: number) => {
      const index = letterIndex(at);
      if (index < 0) return false;
      usedTokens.add(at);
      usedLetters.add(index);
      letterMultipliers[index] = multiplier;
      return true;
    };
    // A letter followed by "is" or a bonus word belongs to the next bonus
    const isFree = (at: number) => !LINKS.has(rest[at + 1]) && !(rest[at + 1] in MULTIPLIERS) && rest[at + 1] !== 'blank';

    // Either side can list several letters: "D and S"
    if (take(before)) {
      while (rest[before - 1] === 'and' && take(before - 2)) before -= 2;
    } else if (!LINKS.has(rest[after + 1]) && take(after)) {
      while (rest[after + 1] === 'and' && isFree(after + 2) && take(after + 2)) after += 2;
    } else {
      missed = true;
    }
  };

  rest.forEach((token, i) => {
    if (token === 'blank') return place(i, i + 1, 0);
    const multiplier = MULTIPLIERS[token];
    if (!multiplier) return;
    if (/^words?$/.test(rest[i + 1])) wordMultiplier *= multiplier;
    else place(i, /^letters?$/.test(rest[i + 1]) ? i + 2 : i + 1, multiplier);
  });

  return {
    word: word.toUpperCase(),
    letterMultipliers,
    wordMultiplier,
    bingo: /\bbingo\b|\ball (7|seven)\b/.test(rest.join(' ')),
    missed
  };
};
