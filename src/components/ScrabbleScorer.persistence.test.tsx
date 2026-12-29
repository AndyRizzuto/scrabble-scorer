import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ScrabbleScorer from './ScrabbleScorer';
import { loadSavedGames, STORAGE_KEY } from '../utils/gameStorage';

const startGame = (name: string) => {
  fireEvent.change(screen.getByPlaceholderText('Andrew'), { target: { value: name } });
  fireEvent.click(screen.getByText('Start Game'));
};

describe('ScrabbleScorer saved games', () => {
  beforeEach(() => localStorage.clear());

  it('asks for players on first launch', () => {
    render(<ScrabbleScorer />);
    expect(screen.getByText('Game Setup')).toBeTruthy();
  });

  it('returns to the game after the app is reopened', () => {
    const first = render(<ScrabbleScorer />);
    startGame('Zelda');
    first.unmount();

    render(<ScrabbleScorer />);
    expect(screen.queryByText('Game Setup')).toBeNull();
    expect(screen.getByText('Complete Turn')).toBeTruthy();
    expect(screen.getAllByText(/Zelda/).length).toBeGreaterThan(0);
  });

  it('does not save invented wins', () => {
    render(<ScrabbleScorer />);
    startGame('Zelda');
    expect(loadSavedGames()!.gameWins).toEqual({ player1: [], player2: [] });
  });

  it('records the time when the app goes to the background', () => {
    render(<ScrabbleScorer />);
    startGame('Zelda');
    const later = Date.now() + 60_000;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).savedAt).toBe(later);
    clock.mockRestore();
    visibility.mockRestore();
  });
});
