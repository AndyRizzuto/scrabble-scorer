import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import WordChecker from './WordChecker';

const serveWords = () =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => 'cat\ndog\ndogs\nsat\n' })));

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

  it('leaves dictated text alone while it is still arriving', async () => {
    render(<WordChecker />);
    expect((await type('Play dog, D is')).value).toBe('Play dog, D is');
    expect(await screen.findByText('Yes')).toBeTruthy();
  });

  it('scores a spoken play', async () => {
    render(<WordChecker />);
    await type('Play dog, D is double letter, triple word');
    expect(await screen.findByText('Yes')).toBeTruthy();
    expect(screen.getByText('21 points')).toBeTruthy();
    expect(screen.getByLabelText('D, double letter')).toBeTruthy();
  });

  it('changes a letter bonus by tapping its tile', async () => {
    render(<WordChecker />);
    await type('dog');
    fireEvent.click(await screen.findByLabelText('D, no bonus'));
    expect(screen.getByText('7 points')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('D, double letter'));
    expect(screen.getByText('9 points')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('D, triple letter'));
    expect(screen.getByText('3 points')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('D, blank tile'));
    expect(screen.getByText('5 points')).toBeTruthy();
  });

  it('changes the word bonus and the seven-tile bonus by tapping', async () => {
    render(<WordChecker />);
    await type('dog');
    fireEvent.click(await screen.findByText('Word ×1'));
    expect(screen.getByText('10 points')).toBeTruthy();
    fireEvent.click(screen.getByText('Used all 7 tiles +50'));
    expect(screen.getByText('60 points')).toBeTruthy();
  });

  it('says so when a spoken bonus could not be placed', async () => {
    render(<WordChecker />);
    await type('dog, X is double letter');
    expect(await screen.findByText(/couldn't place a bonus/i)).toBeTruthy();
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

  it('adds up several words, with bonuses for each', async () => {
    render(<WordChecker />);
    await type('dogs + sat');
    expect(await screen.findByText('Yes')).toBeTruthy();
    expect(screen.getByText('9 points')).toBeTruthy();
    const sat = within(screen.getByRole('group', { name: 'SAT' }));
    fireEvent.click(sat.getByLabelText('S, no bonus'));
    expect(screen.getByText('10 points')).toBeTruthy();
    fireEvent.click(sat.getByText('Word ×1'));
    expect(screen.getByText('14 points')).toBeTruthy();
    fireEvent.click(screen.getByText('Used all 7 tiles +50'));
    expect(screen.getByText('64 points')).toBeTruthy();
  });

  it('keeps tapped bonuses while another word is added', async () => {
    render(<WordChecker />);
    const box = await type('dogs');
    fireEvent.click(await screen.findByLabelText('D, no bonus'));
    fireEvent.click(screen.getByText('Used all 7 tiles +50'));
    fireEvent.click(screen.getByText('+ Word'));
    expect(box.value).toBe('dogs + ');
    expect(document.activeElement).toBe(box);
    await type('dogs + sat');
    expect(screen.getByText('61 points')).toBeTruthy();
    fireEvent.click(screen.getByText('Clear'));
    await type('dogs');
    expect(screen.getByText('6 points')).toBeTruthy();
  });

  it('names the word that is missing and gives no total', async () => {
    render(<WordChecker />);
    await type('dogs + zyx');
    expect(await screen.findByText('ZYX is not in our list')).toBeTruthy();
    expect(screen.queryByText('Yes')).toBeNull();
    expect(screen.getByText('Check ZYX').getAttribute('href')).toBe('https://scrabble.merriam.com/finder/zyx');
    fireEvent.click(screen.getByText('Allow ZYX'));
    expect(await screen.findByText('Yes')).toBeTruthy();
  });

  it('shows what to say without losing the play', async () => {
    render(<WordChecker />);
    const box = await type('dog');
    fireEvent.click(await screen.findByLabelText('D, no bonus'));
    fireEvent.click(screen.getByLabelText('What you can say'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('“Play dogs, plus sat”')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(box.value).toBe('dog');
    expect(screen.getByText('7 points')).toBeTruthy();
  });
});
