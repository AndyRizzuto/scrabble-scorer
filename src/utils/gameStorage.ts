import { Game } from '../types/game';

// Prefixed because every site on the same github.io address shares storage.
export const STORAGE_KEY = 'skorebored:games';
const VERSION = 1;

export interface SavedGames {
  games: Game[];
  currentGameId: string | null;
  gameWins: { player1: number[]; player2: number[] };
}

export const saveGames = (state: SavedGames, now = Date.now()): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, savedAt: now, ...state }));
  } catch (error) {
    console.error('Could not save games:', error);
  }
};

export const loadSavedGames = (now = Date.now()): SavedGames | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (saved?.version !== VERSION || !Array.isArray(saved.games)) return null;

    // Time the app was closed counts as paused, so clocks don't run overnight.
    const closedFor = Math.max(0, now - saved.savedAt);
    return {
      games: saved.games.map((game: Game) =>
        game.status === 'active'
          ? {
              ...game,
              pausedTime: game.pausedTime + closedFor,
              currentTurnStartTime: game.currentTurnStartTime && game.currentTurnStartTime + closedFor
            }
          : game
      ),
      currentGameId: saved.currentGameId,
      gameWins: saved.gameWins
    };
  } catch {
    return null;
  }
};
