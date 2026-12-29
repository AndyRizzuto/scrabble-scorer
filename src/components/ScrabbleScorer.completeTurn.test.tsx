import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ScrabbleScorer from './ScrabbleScorer';
import { loadSavedGames } from '../utils/gameStorage';

vi.mock('../utils/scoring', async importActual => ({
  ...(await importActual<typeof import('../utils/scoring')>()),
  validateWord: vi.fn(async (word: string) => ({ word, valid: true }))
}));

const completeTurn = () => screen.getByText('Complete Turn').closest('button')!;

const typeWord = async (word: string) => {
  word.split('').forEach((letter, i) =>
    fireEvent.change(screen.getAllByRole('textbox')[i], { target: { value: letter } })
  );
  await waitFor(() => expect(completeTurn().disabled).toBe(false));
};

const savedGame = () => loadSavedGames()!.games[0];

describe('Complete Turn', () => {
  beforeEach(() => {
    localStorage.clear();
    render(<ScrabbleScorer />);
    fireEvent.click(screen.getByText('Start Game'));
    fireEvent.click(screen.getByRole('button', { name: 'Game' }));
  });

  it('scores the word on the tiles and passes the turn', async () => {
    await typeWord('CAT');
    fireEvent.click(completeTurn());

    await waitFor(() => expect(savedGame().currentPlayer).toBe(2));
    expect(savedGame().gameHistory.map(entry => entry.word)).toEqual(['CAT']);
    expect(savedGame().players.player1.score).toBe(5);
    expect(savedGame().usedLetters).toEqual({ C: 1, A: 1, T: 1 });
  });

  it('scores shelf words together with the word on the tiles', async () => {
    await typeWord('CAT');
    fireEvent.click(screen.getByText('Add Word'));
    await typeWord('DOG');
    fireEvent.click(completeTurn());

    await waitFor(() => expect(savedGame().currentPlayer).toBe(2));
    const words = savedGame().gameHistory.filter(entry => !entry.isTurnSummary);
    expect(words.map(entry => entry.word)).toEqual(['CAT', 'DOG']);
    expect(savedGame().players.player1.score).toBe(10);
    expect(savedGame().currentTurnWords).toEqual([]);
  });
});
