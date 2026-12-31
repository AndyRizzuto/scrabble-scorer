// Turns typed or dictated text such as "Play dog, D is double letter" into a play.
// Also reads shorthand: "do(x3)g" is a triple O, and "dog x3" is a triple word.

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

// "(x3)", "(3)", "(3x)" or a bare "x3". The bracket may not be closed yet.
const MARK = String.raw`\(x?\d+x?\)?|x\d+`;

// Takes the shorthand out of the text, leaving words the rest of the parser understands
const readShorthand = (text: string) => {
  let wordMultiplier = 1;
  let invalid = false;
  let marked: { word: string; letterMultipliers: number[] } | null = null;

  const rest = text
    .toLowerCase()
    .replace(/[×*]/g, 'x')
    .replace(/(^|[^a-z])\(([a-z]+)\)/g, '$1$2 ') // "(dog)x3"
    .replace(/([a-z])\(x?$/, '$1') // still typing "(x3)"
    // After a space it's for the whole word
    .replace(/(?:^|\s)(?:\(?x ?(\d+)\)*|\(?(\d+)x\)*)(?![a-z\d])/g, (_, a, b) => {
      const multiplier = Number(a ?? b);
      if (multiplier >= 1 && multiplier <= 3) wordMultiplier *= multiplier;
      else invalid = true;
      return ' ';
    })
    // Attached to a letter it's for that letter
    .replace(/[^\s,]+/g, chunk => {
      if (marked || !new RegExp(`[a-z](?:${MARK})`).test(chunk)) return chunk;
      let word = '';
      const letterMultipliers: number[] = [];
      for (const [part] of chunk.matchAll(new RegExp(`${MARK}|[a-z]`, 'g'))) {
        if (/^[a-z]$/.test(part)) {
          word += part;
          letterMultipliers.push(1);
          continue;
        }
        const multiplier = Number(part.replace(/\D/g, ''));
        if (word && multiplier <= 3) letterMultipliers[word.length - 1] = multiplier;
        else invalid = true;
      }
      marked = { word, letterMultipliers };
      return word;
    });

  return { rest, wordMultiplier, invalid, marked: marked as { word: string; letterMultipliers: number[] } | null };
};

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
  const shorthand = readShorthand(text);
  const tokens = tokenize(shorthand.rest);
  while (tokens[0] === ',') tokens.shift();
  const { word, end } = findWord(tokens);
  const rest = tokens.slice(end).filter(token => token !== ',');

  const { marked } = shorthand;
  const marksFit = marked?.word === word;
  const letterMultipliers: number[] = marked && marksFit ? [...marked.letterMultipliers] : new Array(word.length).fill(1);
  let wordMultiplier = shorthand.wordMultiplier;
  let missed = shorthand.invalid || (marked !== null && !marksFit);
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

// "plus S is double letter" or "plus a triple word" adds a bonus to the same word, not another word
const LETTER_NAME = `(?:[a-z]|letter|${Object.keys(LETTER_SOUNDS).join('|')})`;
const BONUS_NEXT = new RegExp(
  '^[\\s,]*(?:' +
    [
      '(?:an? |the )?(?:double|triple) (?:letter|word)s?\\b',
      `(?:the )?(?:(?:${Object.keys(ORDINALS).join('|')}) )?${LETTER_NAME} (?:is|are|on|gets|has) (?:(?:on|a|the) )*(?:double|triple|blank)\\b`,
      '(?:a )?blank [a-z]\\b',
      '(?:used |using )?all (?:7|seven)\\b'
    ].join('|') +
    ')'
);

// What can follow PLUS or AND when it's the word being played, as in "play plus, P is double letter"
const isTheWord = (after: string) => {
  const next = after.trimStart();
  return (
    !/^[\s.?!]*[a-z(]/.test(next) ||
    /^(?:plus|and)\b/.test(next) ||
    AFTER_WORD.has(next.match(/^[a-z]+/)?.[0] ?? '') ||
    BONUS_NEXT.test(next) ||
    /^\(?x ?\d/.test(next)
  );
};

// With no word after it, as in "dogs plus", PLUS or AND is itself being played
const NO_WORD_NEXT = /^[\s,.?!]*(?:\+|\(?x ?\d|$)/;

// "and it's a triple word", "and the S" or "and second O" carries on with the bonuses
const MORE_BONUS = new RegExp(
  "^[\\s,]*(?:(?:it's|its|it|is|on|gets|has|with|also|the|a|an) )*(?:" +
    [
      '(?:double|triple) (?:letter|word)s?\\b',
      `(?:${Object.keys(ORDINALS).join('|')}) ${LETTER_NAME}\\b`,
      'the [a-z]\\b'
    ].join('|') +
    ')'
);

// "D and S are double letters" lists letters, but "dogs and sat" is two words
const joinsBonuses = (before: string, after: string) => {
  if (BONUS_NEXT.test(after) || MORE_BONUS.test(after) || /^[\s,]*bingo\b/.test(after)) return true;

  const said = tokenize(before).filter(token => token !== ',');
  const next = tokenize(after).filter(token => token !== ',');
  const isBonus = (token: string) => token in MULTIPLIERS || token === 'blank';
  const hasBonus = said.some(isBonus);
  // A letter by itself, unless it's the start of a word still being typed
  if (/^[a-z]$/.test(next[0] ?? '')) return spelledLength(next, 0) < 2 && (hasBonus || next.length > 1);
  // TEA is a letter in "double letter on see and tea"
  const afterLetter = said.length > findWord(said).end && toLetter(said[said.length - 1]) !== undefined;
  return afterLetter && toLetter(next[0]) !== undefined && (hasBonus || isBonus(next[1] ?? ''));
};

// One play can make several words: "dogs + sat", "play dogs, plus sat" or "dogs and sat"
export const parsePlays = (text: string): Play[] => {
  const segments = [''];
  const lower = text.toLowerCase().replace(/’/g, "'");
  let from = 0;
  for (const match of lower.matchAll(/\+|\b(?:plus|and)\b/g)) {
    const [joiner] = match;
    const last = segments.length - 1;
    const after = lower.slice(match.index + joiner.length);
    segments[last] += lower.slice(from, match.index);
    from = match.index + joiner.length;

    const spoken = joiner !== '+';
    const hasWord = tokenize(segments[last]).some(token => token !== ',' && !LEAD_INS.has(token));
    if (spoken && !hasWord && isTheWord(after)) segments[last] += joiner;
    else if (spoken && hasWord && NO_WORD_NEXT.test(after)) segments.push(joiner);
    else if (joiner === 'and' && hasWord && joinsBonuses(segments[last], after)) segments[last] += joiner;
    else if (hasWord && (BONUS_NEXT.test(after) || (spoken && /^[\s,]*bingo\b/.test(after)))) segments[last] += ' , ';
    else segments.push('');
  }
  segments[segments.length - 1] += lower.slice(from);

  const plays = segments.map(parsePlay).filter(play => play.word);
  return plays.length ? plays : [parsePlay('')];
};
