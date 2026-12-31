import type { Play } from './parsePlay';

interface Example {
  label: string;
  say: string;
  means: Partial<Play>[]; // checked by parsePlay.test.ts, so the help is always true
}

export const PHRASES: Example[] = [
  { label: 'Check a word', say: 'Play dog', means: [{ word: 'DOG' }] },
  { label: 'Spell it out', say: 'Play Q I', means: [{ word: 'QI' }] },
  { label: 'Letter bonus', say: 'Play dog, D is double letter', means: [{ word: 'DOG', letterMultipliers: [2, 1, 1] }] },
  { label: 'Repeated letter', say: 'Play book, second O is triple letter', means: [{ word: 'BOOK', letterMultipliers: [1, 1, 3, 1] }] },
  { label: 'Word bonus', say: 'Play dog, triple word', means: [{ word: 'DOG', wordMultiplier: 3 }] },
  { label: 'Blank tile', say: 'Play dog, G is blank', means: [{ word: 'DOG', letterMultipliers: [1, 1, 0] }] },
  { label: 'All 7 tiles', say: 'Play quizzed, bingo', means: [{ word: 'QUIZZED', bingo: true }] },
  { label: 'Several words', say: 'Play dogs, plus sat', means: [{ word: 'DOGS' }, { word: 'SAT' }] }
];

export const SHORTHAND: Example[] = [
  { label: 'Triple O', say: 'do(x3)g', means: [{ word: 'DOG', letterMultipliers: [1, 3, 1] }] },
  { label: 'Blank O', say: 'do(x0)g', means: [{ word: 'DOG', letterMultipliers: [1, 0, 1] }] },
  { label: 'Triple word', say: 'dog x3', means: [{ word: 'DOG', wordMultiplier: 3 }] },
  { label: 'Two words', say: 'dogs + sat', means: [{ word: 'DOGS' }, { word: 'SAT' }] }
];
