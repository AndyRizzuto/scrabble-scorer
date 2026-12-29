import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import WordChecker from './WordChecker';

const serveWords = () =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => 'cat\ndog\n' })));

const type = async (word: string) => {
  const box = await screen.findByLabelText('Word to check');
  fireEvent.change(box, { target: { value: word } });
  return box as HTMLInputElement;
};

describe('WordChecker', () => {
  beforeEach(() => {
    localStorage.clear();
    serveWords();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('says yes to a word, with its points', async () => {
    render(<WordChecker />);
    await type('dog');
    expect(await screen.findByText('Yes')).toBeTruthy();
    expect(screen.getByText(/5 points/)).toBeTruthy();
  });

  it('says no to a non-word and links to the final say', async () => {
    render(<WordChecker />);
    await type('zzz');
    expect(await screen.findByText('Not in our list')).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('https://scrabble.merriam.com/finder/zzz');
  });

  it('does not say no while a word is still being typed', async () => {
    render(<WordChecker />);
    await type('ca');
    expect(screen.queryByText('Not in our list')).toBeNull();
    await type('cat');
    expect(await screen.findByText('Yes')).toBeTruthy();
  });

  it('ignores spaces and punctuation', async () => {
    render(<WordChecker />);
    expect((await type(' d.og ')).value).toBe('DOG');
  });

  it('clears for the next word', async () => {
    render(<WordChecker />);
    const box = await type('dog');
    fireEvent.click(screen.getByText('Clear'));
    expect(box.value).toBe('');
    expect(screen.queryByText('Yes')).toBeNull();
  });

  it('allows a word and remembers it next time', async () => {
    const first = render(<WordChecker />);
    await type('zyx');
    fireEvent.click(await screen.findByText('Allow this word'));
    expect(await screen.findByText('Yes')).toBeTruthy();
    first.unmount();

    render(<WordChecker />);
    await type('zyx');
    expect(await screen.findByText('Yes')).toBeTruthy();
  });

  it('can take back an allowed word', async () => {
    render(<WordChecker />);
    await type('zyx');
    fireEvent.click(await screen.findByText('Allow this word'));
    fireEvent.click(await screen.findByText('Undo'));
    expect(await screen.findByText('Not in our list')).toBeTruthy();
    expect(localStorage.getItem('skorebored:allowed-words')).toBe('[]');
  });

  it('offers a retry when the word list cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
    render(<WordChecker />);
    const retry = await screen.findByText('Try again');
    serveWords();
    fireEvent.click(retry);
    expect(await screen.findByLabelText('Word to check')).toBeTruthy();
  });
});
