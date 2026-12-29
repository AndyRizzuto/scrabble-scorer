import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSavedGames, saveGames, STORAGE_KEY } from './gameStorage';
import { Game } from '../types/game';

const makeGame = (overrides: Partial<Game> = {}): Game => ({
  id: 'game-1',
  status: 'active',
  startTime: 1_000,
  pausedTime: 0,
  currentTurnStartTime: 2_000,
  players: {
    player1: { id: 1, name: 'Ann', score: 12 },
    player2: { id: 2, name: 'Bo', score: 30 }
  },
  currentPlayer: 2,
  gameHistory: [{ player: 1, word: 'CAT', points: 12, time: '2026-01-01T00:00:00.000Z' }],
  currentTurnWords: [],
  tilesRemaining: 98,
  usedLetters: { C: 1, A: 1, T: 1 },
  ...overrides
});

const wins = { player1: [5], player2: [] };

describe('gameStorage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('returns null when nothing has been saved', () => {
    expect(loadSavedGames()).toBeNull();
  });

  it('restores saved games, the current game and wins', () => {
    const state = { games: [makeGame()], currentGameId: 'game-1', gameWins: wins };
    saveGames(state, 5_000);
    expect(loadSavedGames(5_000)).toEqual(state);
  });

  it('counts time the app was closed as paused for an active game', () => {
    saveGames({ games: [makeGame({ pausedTime: 100 })], currentGameId: 'game-1', gameWins: wins }, 5_000);
    const game = loadSavedGames(65_000)!.games[0];
    expect(game.pausedTime).toBe(60_100);
    expect(game.currentTurnStartTime).toBe(62_000);
  });

  it('leaves the timing of a paused game alone', () => {
    const paused = makeGame({ status: 'paused', lastPauseStart: 4_000 });
    saveGames({ games: [paused], currentGameId: 'game-1', gameWins: wins }, 5_000);
    expect(loadSavedGames(65_000)!.games[0]).toEqual(paused);
  });

  it.each(['not json', 'null', '{"version":99,"games":[]}', '{"version":1,"games":"oops"}'])(
    'ignores unusable saved data: %s',
    raw => {
      localStorage.setItem(STORAGE_KEY, raw);
      expect(loadSavedGames()).toBeNull();
    }
  );

  it('keeps the app running when storage is full', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => saveGames({ games: [], currentGameId: null, gameWins: wins })).not.toThrow();
  });
});
