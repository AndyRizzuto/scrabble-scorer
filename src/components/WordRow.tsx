import React from 'react';
import type { Play } from '../utils/parsePlay';
import { calculateBonusPoints } from '../utils/scoring';

const TILE_STYLES: Record<number, { name: string; label: string; colors: string }> = {
  1: { name: 'no bonus', label: '', colors: 'bg-amber-50 border-amber-300 text-gray-900' },
  2: { name: 'double letter', label: '×2', colors: 'bg-sky-200 border-sky-500 text-sky-950' },
  3: { name: 'triple letter', label: '×3', colors: 'bg-blue-700 border-blue-900 text-white' },
  0: { name: 'blank tile', label: 'blank', colors: 'bg-white border-dashed border-gray-400 text-gray-400' }
};
const NEXT_LETTER_BONUS: Record<number, number> = { 1: 2, 2: 3, 3: 0, 0: 1 };

export const BONUS_BUTTON = 'px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:text-lg font-medium touch-manipulation';
export const buttonColors = (on: boolean) => (on ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-800');

interface Props {
  play: Play;
  showPoints: boolean;
  onChange: (play: Play) => void;
}

// One word of the play, as tiles to tap
const WordRow: React.FC<Props> = ({ play, showPoints, onChange }) => {
  const { word, letterMultipliers, wordMultiplier } = play;
  const points = calculateBonusPoints(word, letterMultipliers, wordMultiplier);

  const cycleLetter = (index: number) =>
    onChange({ ...play, letterMultipliers: letterMultipliers.map((m, i) => (i === index ? NEXT_LETTER_BONUS[m] : m)) });

  return (
    <div role="group" aria-label={word} className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
      <div className="w-full sm:w-auto flex flex-wrap justify-center gap-1 sm:gap-2">
        {[...word].map((letter, i) => {
          const { name, label, colors } = TILE_STYLES[letterMultipliers[i]];
          return (
            <button
              key={i}
              onClick={() => cycleLetter(i)}
              aria-label={`${letter}, ${name}`}
              className={`flex-1 min-w-[2rem] max-w-[3.25rem] h-14 sm:flex-none sm:w-16 sm:max-w-none sm:h-20 rounded-lg border-2 flex flex-col items-center justify-center touch-manipulation ${colors}`}
            >
              <span className="text-2xl sm:text-3xl font-bold leading-none">{letter}</span>
              <span className="text-xs sm:text-sm h-4 sm:h-5">{label}</span>
            </button>
          );
        })}
      </div>
      <button
        onClick={() => onChange({ ...play, wordMultiplier: wordMultiplier === 1 ? 2 : wordMultiplier === 2 ? 3 : 1 })}
        className={`${BONUS_BUTTON} ${buttonColors(wordMultiplier > 1)}`}
      >
        Word ×{wordMultiplier}
      </button>
      {showPoints && <p className="min-w-[2.5rem] text-2xl font-bold text-gray-800 text-center">{points}</p>}
    </div>
  );
};

export default WordRow;
