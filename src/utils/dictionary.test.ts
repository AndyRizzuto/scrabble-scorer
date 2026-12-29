import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadWords, allowWord, lookupUrl } from './dictionary';

const serve = (body: string, ok = true) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, status: ok ? 200 : 404, text: async () => body })));

describe('dictionary', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('knows the words in the list and nothing else', async () => {
    serve('cat\r\ndog\n');
    const words = await loadWords();
    expect(words.has('CAT')).toBe(true);
    expect(words.has('DOG')).toBe(true);
    expect(words.has('ZZZ')).toBe(false);
    expect(words.has('')).toBe(false);
  });

  it('adds newer words the list is missing', async () => {
    serve('cat\n');
    const words = await loadWords();
    expect(['QI', 'ZA', 'EW', 'OK', 'ZEN'].filter(word => !words.has(word))).toEqual([]);
  });

  it('remembers words the players have allowed', async () => {
    serve('cat\n');
    allowWord('ZYX');
    allowWord('SELFIE');
    const words = await loadWords();
    expect(words.has('ZYX')).toBe(true);
    expect(words.has('SELFIE')).toBe(true);
  });

  it('still loads when the allowed words are unreadable', async () => {
    serve('cat\n');
    localStorage.setItem('skorebored:allowed-words', 'not json');
    expect((await loadWords()).has('CAT')).toBe(true);
  });

  it('fails instead of treating an error page as the list', async () => {
    serve('Not found', false);
    await expect(loadWords()).rejects.toThrow();
  });

  it('links to the Merriam-Webster page for a word', () => {
    expect(lookupUrl('QI')).toBe('https://scrabble.merriam.com/finder/qi');
  });
});
