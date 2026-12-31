import { describe, expect, it } from 'vitest';
import { parsePlay, parsePlays } from './parsePlay';
import { PHRASES, SHORTHAND } from './phrases';

const word = (text: string) => parsePlay(text).word;
const bonuses = (text: string) => parsePlay(text).letterMultipliers;

describe('parsePlay: the word', () => {
  it.each([
    ['dog', 'DOG'],
    [' d.og ', 'DOG'],
    ['Play dog', 'DOG'],
    ['Played dog.', 'DOG'],
    ["I'm playing dog", 'DOG'],
    ['Is dog a word?', 'DOG'],
    ['check the word dog', 'DOG'],
    ['q i', 'QI'],
    ['Play Q I.', 'QI'],
    ['spell z a', 'ZA'],
    ['double u e b', 'WEB'],
    ['Play has', 'HAS'],
    ['play is, S is double letter', 'IS'],
    ['Okay play dog', 'DOG'],
    ['um dog', 'DOG'],
    ['', '']
  ])('%s -> %s', (text, expected) => expect(word(text)).toBe(expected));

  it.each(['play', 'is', 'check', 'word', 'the', 'double', 'blank', 'bingo', 'letter', 'all'])(
    'still checks "%s" as a word by itself',
    text => expect(word(text)).toBe(text.toUpperCase())
  );
});

describe('parsePlay: bonuses', () => {
  it.each([
    ['play dog, D is double letter', [2, 1, 1]],
    ['Play dog D is double letter', [2, 1, 1]],
    ['dog d is on a triple letter', [3, 1, 1]],
    ['dog double letter on the g', [1, 1, 2]],
    ['dog with a triple letter on o', [1, 3, 1]],
    ['dog, D is double letter and G is triple letter', [2, 1, 3]],
    ['dog double letter d triple letter o', [2, 3, 1]],
    ['q i, q is triple letter', [3, 1]],
    ['q i q is triple letter', [3, 1]],
    ['play P is double letter', [2, 1, 1, 1]],
    ['play dog, G is blank', [1, 1, 0]],
    ['dog with a blank o', [1, 0, 1]],
    ['dogs double letter on D and S', [2, 1, 1, 2]],
    ['dogs, D and S are double letters', [2, 1, 1, 2]],
    ['dogs, D is double letter and S is triple letter', [2, 1, 1, 3]],
    ['dogs triple letter on D and S is double letter', [3, 1, 1, 2]],
    ['car double letter on C and a triple word', [2, 1, 1]],
    ['play dog de is double letter', [2, 1, 1]]
  ])('%s', (text, expected) => expect(bonuses(text)).toEqual(expected));

  it('hears letters written as words', () => {
    expect(bonuses('cat, see is double letter')).toEqual([2, 1, 1]);
    expect(bonuses('cat, tea is triple letter')).toEqual([1, 1, 3]);
    expect(bonuses('web, double u is double letter')).toEqual([2, 1, 1]);
  });

  it('picks the right one of repeated letters', () => {
    expect(bonuses('book, second O is double letter')).toEqual([1, 1, 2, 1]);
    expect(bonuses('book, O is double letter, O is triple letter')).toEqual([1, 2, 3, 1]);
    expect(bonuses('book, last letter is triple letter')).toEqual([1, 1, 1, 3]);
    expect(bonuses('book, first letter is double letter')).toEqual([2, 1, 1, 1]);
  });

  it('understands word bonuses', () => {
    expect(parsePlay('dog on a double word').wordMultiplier).toBe(2);
    expect(parsePlay('play dog triple word score').wordMultiplier).toBe(3);
    expect(parsePlay('dog double word double word').wordMultiplier).toBe(4);
    expect(parsePlay('dog').wordMultiplier).toBe(1);
  });

  it('combines letter and word bonuses', () => {
    expect(parsePlay('play dog, D is double letter, triple word')).toMatchObject({
      word: 'DOG', letterMultipliers: [2, 1, 1], wordMultiplier: 3, missed: false
    });
  });

  it('understands using all seven tiles', () => {
    expect(parsePlay('playing bingo').bingo).toBe(false);
    expect(parsePlay('quizzed, bingo').bingo).toBe(true);
    expect(parsePlay('quizzed using all seven tiles').bingo).toBe(true);
    expect(parsePlay('quizzed').bingo).toBe(false);
  });

  it('admits when it cannot place a bonus', () => {
    expect(parsePlay('dog, X is double letter')).toMatchObject({ letterMultipliers: [1, 1, 1], missed: true });
    expect(parsePlay('dog, double letter').missed).toBe(true);
  });
});

describe('parsePlay: typed shorthand', () => {
  it.each([
    ['wo(x3)rd(x2)', 'WORD', [1, 3, 1, 2], 1],
    ['word x3', 'WORD', [1, 1, 1, 1], 3],
    ['(word x3)', 'WORD', [1, 1, 1, 1], 3],
    ['(word) x2', 'WORD', [1, 1, 1, 1], 2],
    ['(word)x2', 'WORD', [1, 1, 1, 1], 2],
    ['word (x2)', 'WORD', [1, 1, 1, 1], 2],
    ['word x2 x2', 'WORD', [1, 1, 1, 1], 4],
    ['(wo(x3)rd(x2) x3)', 'WORD', [1, 3, 1, 2], 3],
    ['WO(X3)RD(X2) X2', 'WORD', [1, 3, 1, 2], 2],
    ['wox3rdx2', 'WORD', [1, 3, 1, 2], 1],
    ['wo(3)rd(2x)', 'WORD', [1, 3, 1, 2], 1],
    ['wo(×3)rd*2', 'WORD', [1, 3, 1, 2], 1],
    ['fox(x3)', 'FOX', [1, 1, 3], 1],
    ['fox x3', 'FOX', [1, 1, 1], 3],
    ['do(x0)g', 'DOG', [1, 0, 1], 1],
    ['play do(x3)g, triple word', 'DOG', [1, 3, 1], 3],
    ['do(x3)g, D is double letter', 'DOG', [2, 3, 1], 1]
  ])('%s', (text, word, letterMultipliers, wordMultiplier) =>
    expect(parsePlay(text)).toMatchObject({ word, letterMultipliers, wordMultiplier, missed: false })
  );

  it('never reads a half-typed multiplier as letters', () => {
    for (const text of ['bo(', 'bo(x', 'bo(x3', 'bo(x3)']) expect(word(text)).toBe('BO');
  });

  it('admits when a multiplier makes no sense', () => {
    expect(parsePlay('do(x9)g')).toMatchObject({ word: 'DOG', letterMultipliers: [1, 1, 1], missed: true });
    expect(parsePlay('dog x9')).toMatchObject({ word: 'DOG', wordMultiplier: 1, missed: true });
  });

  it('leaves "all 7 tiles" alone', () => {
    expect(parsePlay('quizzed x2 all 7 tiles')).toMatchObject({ word: 'QUIZZED', wordMultiplier: 2, bingo: true, missed: false });
  });
});

describe('parsePlays: several words', () => {
  const words = (text: string) => parsePlays(text).map(p => p.word);

  it.each([
    ['dogs + sat', ['DOGS', 'SAT']],
    ['dogs+sat+at', ['DOGS', 'SAT', 'AT']],
    ['Play dogs, plus sat', ['DOGS', 'SAT']],
    ['Play dogs. Plus, sat.', ['DOGS', 'SAT']],
    ['dogs plus q i', ['DOGS', 'QI']],
    ['is plus sat', ['IS', 'SAT']],
    ['dogs + plus sat', ['DOGS', 'SAT']],
    ['plus sat', ['SAT']],
    ['dogs +', ['DOGS']],
    ['dogs and sat', ['DOGS', 'SAT']],
    ['Play dogs, and sat.', ['DOGS', 'SAT']],
    ['dogs and sat and at', ['DOGS', 'SAT', 'AT']],
    ['dogs and q i', ['DOGS', 'QI']],
    ['dogs and tea', ['DOGS', 'TEA']],
    ['be and tea', ['BE', 'TEA']],
    ['dogs and the', ['DOGS', 'THE']],
    ['dogs and blank', ['DOGS', 'BLANK']],
    ['dogs and plus sat', ['DOGS', 'SAT']],
    ['dogs and s', ['DOGS', 'S']],
    ['and sat', ['SAT']],
    ['sand', ['SAND']],
    ['+ sat', ['SAT']],
    ['dogs + + sat', ['DOGS', 'SAT']],
    ['surplus', ['SURPLUS']],
    ['dog', ['DOG']],
    ['', ['']]
  ])('%s', (text, expected) => expect(words(text)).toEqual(expected));

  it.each([
    ['plus', ['PLUS']],
    ['Play plus', ['PLUS']],
    ['play plus, P is double letter', ['PLUS']],
    ['plus x2', ['PLUS']],
    ['plus + sat', ['PLUS', 'SAT']],
    ['dogs plus plus', ['DOGS', 'PLUS']],
    ['dogs plus', ['DOGS', 'PLUS']],
    ['Play dogs. Plus.', ['DOGS', 'PLUS']],
    ['dogs and plus', ['DOGS', 'PLUS']],
    ['dogs plus + sat', ['DOGS', 'PLUS', 'SAT']],
    ['plus and minus', ['PLUS', 'MINUS']],
    ['and', ['AND']],
    ['Play and', ['AND']],
    ['play and, A is double letter', ['AND']],
    ['and x2', ['AND']],
    ['dogs plus and', ['DOGS', 'AND']],
    ['dogs and', ['DOGS', 'AND']]
  ])('keeps PLUS and AND as words: %s', (text, expected) => expect(words(text)).toEqual(expected));

  it('gives each word its own bonuses', () => {
    expect(parsePlays('play dogs, S is double letter, plus sat, S is double letter, triple word')).toMatchObject([
      { word: 'DOGS', letterMultipliers: [1, 1, 1, 2], wordMultiplier: 1, missed: false },
      { word: 'SAT', letterMultipliers: [2, 1, 1], wordMultiplier: 3, missed: false }
    ]);
    expect(parsePlays('dogs(x2) x3 + s(x2)at')).toMatchObject([
      { word: 'DOGS', letterMultipliers: [1, 1, 1, 2], wordMultiplier: 3 },
      { word: 'SAT', letterMultipliers: [2, 1, 1], wordMultiplier: 1 }
    ]);
  });

  it('hears "plus" before a bonus as part of the same word', () => {
    expect(parsePlays('dog, D is double letter plus triple word')).toMatchObject([
      { word: 'DOG', letterMultipliers: [2, 1, 1], wordMultiplier: 3, missed: false }
    ]);
    expect(parsePlays('dog, D is double letter, plus G is triple letter')).toMatchObject([
      { word: 'DOG', letterMultipliers: [2, 1, 3], missed: false }
    ]);
    expect(parsePlays('dog + a double word')).toMatchObject([{ word: 'DOG', wordMultiplier: 2 }]);
    expect(parsePlays('quizzed plus bingo')).toMatchObject([{ word: 'QUIZZED', bingo: true }]);
  });
});

describe('parsePlays: "and" inside a bonus', () => {
  it.each([
    ['dogs, D and S are double letters', 'DOGS', [2, 1, 1, 2], 1],
    ['dogs double letter on D and S', 'DOGS', [2, 1, 1, 2], 1],
    ['dogs double letter on D and the S', 'DOGS', [2, 1, 1, 1], 1],
    ['dogs, D is double letter and S is triple letter', 'DOGS', [2, 1, 1, 3], 1],
    ['dogs, D is double and S triple', 'DOGS', [2, 1, 1, 3], 1],
    ['cat double letter on see and tea', 'CAT', [2, 1, 2], 1],
    ['cat, see and tea are double letters', 'CAT', [2, 1, 2], 1],
    ['web, B and double u are double letters', 'WEB', [2, 1, 2], 1],
    ['book, first O is double letter and second O is triple letter', 'BOOK', [1, 2, 3, 1], 1],
    ['car double letter on C and a triple word', 'CAR', [2, 1, 1], 3],
    ["dog, D is double letter and it's a triple word", 'DOG', [2, 1, 1], 3]
  ])('%s', (text, word, letterMultipliers, wordMultiplier) =>
    expect(parsePlays(text)).toMatchObject([{ word, letterMultipliers, wordMultiplier }])
  );

  it('still starts a new word after a bonus', () => {
    expect(parsePlays('dogs, S is double letter, and sat, triple word')).toMatchObject([
      { word: 'DOGS', letterMultipliers: [1, 1, 1, 2], wordMultiplier: 1, missed: false },
      { word: 'SAT', letterMultipliers: [1, 1, 1], wordMultiplier: 3, missed: false }
    ]);
    expect(parsePlays('dogs double letter on D and sat')).toMatchObject([
      { word: 'DOGS', letterMultipliers: [2, 1, 1, 1] },
      { word: 'SAT' }
    ]);
    expect(parsePlays('quizzed and bingo')).toMatchObject([{ word: 'QUIZZED', bingo: true }]);
  });
});

describe('the phrases in the help', () => {
  it.each([...PHRASES, ...SHORTHAND])('$say', ({ say, means }) => {
    const plays = parsePlays(say);
    expect(plays).toHaveLength(means.length);
    expect(plays).toMatchObject(means.map(m => ({ missed: false, ...m })));
  });
});
