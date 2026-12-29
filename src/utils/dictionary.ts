// public/words.txt is ENABLE, a public-domain word list. It predates these words.
const NEWER_WORDS =
  'DA EW FE GI KI OI OK PO QI TE ZA QIS ZAS ZEN ZENS APP APPS BLOG BLOGS EMAIL EMAILS EMOJI EMOJIS SELFIE SELFIES BESTIE BESTIES'.split(' ');

// Prefixed because every site on the same github.io address shares storage.
const ALLOWED_KEY = 'skorebored:allowed-words';

export const allowedWords = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(ALLOWED_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveAllowed = (words: string[]) => {
  try {
    localStorage.setItem(ALLOWED_KEY, JSON.stringify(words));
  } catch (error) {
    console.error('Could not save allowed words:', error);
  }
};

export const allowWord = (word: string): void => saveAllowed([...new Set([...allowedWords(), word])]);

export const disallowWord = (word: string): void => saveAllowed(allowedWords().filter(w => w !== word));

export const loadWords = async (): Promise<Set<string>> => {
  const response = await fetch('words.txt');
  if (!response.ok) throw new Error(`Word list failed to load: ${response.status}`);
  const list = (await response.text()).toUpperCase().split(/\s+/).filter(Boolean);
  return new Set([...list, ...NEWER_WORDS, ...allowedWords()]);
};

export const lookupUrl = (word: string): string => `https://scrabble.merriam.com/finder/${word.toLowerCase()}`;
