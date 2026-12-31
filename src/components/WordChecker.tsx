import React, { useCallback, useEffect, useRef, useState } from 'react';
import { reloadApp, watchForUpdate } from '../utils/appUpdate';
import { allowedWords, allowWord, disallowWord, loadWords, lookupUrl } from '../utils/dictionary';
import { parsePlay } from '../utils/parsePlay';
import { calculateBonusPoints } from '../utils/scoring';

// How long to wait after the last letter before saying no
const TYPING_PAUSE_MS = 600;
// How long the box must be empty before switching to a new version
const UPDATE_IDLE_MS = 2000;

const TILE_STYLES: Record<number, { name: string; label: string; colors: string }> = {
  1: { name: 'no bonus', label: '', colors: 'bg-amber-50 border-amber-300 text-gray-900' },
  2: { name: 'double letter', label: '×2', colors: 'bg-sky-200 border-sky-500 text-sky-950' },
  3: { name: 'triple letter', label: '×3', colors: 'bg-blue-700 border-blue-900 text-white' },
  0: { name: 'blank tile', label: 'blank', colors: 'bg-white border-dashed border-gray-400 text-gray-400' }
};
const NEXT_LETTER_BONUS: Record<number, number> = { 1: 2, 2: 3, 3: 0, 0: 1 };

const WordChecker: React.FC = () => {
  const [words, setWords] = useState<Set<string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [play, setPlay] = useState(() => parsePlay(''));
  const [paused, setPaused] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setFailed(false);
    loadWords().then(setWords, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  useEffect(() => watchForUpdate(() => setUpdateReady(true)), []);
  useEffect(() => {
    if (!updateReady || text) return;
    const timer = setTimeout(reloadApp, UPDATE_IDLE_MS);
    return () => clearTimeout(timer);
  }, [updateReady, text]);

  useEffect(() => {
    const timer = setTimeout(() => setPaused(true), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  // The text stays exactly as typed: changing it mid-sentence can interrupt dictation
  const updateText = (value: string) => {
    setText(value);
    setPlay(parsePlay(value));
    setPaused(false);
  };

  const clear = () => {
    updateText('');
    inputRef.current?.focus();
  };

  const { word, letterMultipliers, wordMultiplier, bingo, missed } = play;

  const cycleLetter = (index: number) =>
    setPlay({ ...play, letterMultipliers: letterMultipliers.map((m, i) => (i === index ? NEXT_LETTER_BONUS[m] : m)) });

  const setAllowed = (allowed: boolean) => {
    (allowed ? allowWord : disallowWord)(word);
    setWords(current => {
      const next = new Set(current);
      if (allowed) next.add(word);
      else next.delete(word);
      return next;
    });
  };

  if (failed) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-xl text-gray-700">The word list didn't load.</p>
        <button onClick={load} className="px-6 py-3 rounded-xl bg-blue-600 text-white text-lg font-medium">
          Try again
        </button>
      </div>
    );
  }

  const isWord = words?.has(word) ?? false;
  const verdict = !words || word.length < 2 ? null : isWord ? 'yes' : paused ? 'no' : null;
  const points = calculateBonusPoints(word, letterMultipliers, wordMultiplier, bingo);

  return (
    <div className="space-y-3 sm:space-y-6">
      <div className="flex gap-2 sm:gap-3">
        <input
          ref={inputRef}
          aria-label="Word to check"
          value={text}
          onChange={e => updateText(e.target.value)}
          placeholder="Type or say it"
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className={`min-w-0 flex-1 px-4 py-2 sm:px-5 sm:py-4 ${/[^a-z]/i.test(text.trim()) ? 'text-xl' : 'text-3xl sm:text-5xl font-bold tracking-widest uppercase placeholder:normal-case'} rounded-xl border-2 border-gray-300 focus:border-blue-500 focus:outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400`}
        />
        <button onClick={clear} className="px-4 sm:px-6 rounded-xl bg-gray-200 text-gray-800 text-lg sm:text-xl font-medium active:bg-gray-300">
          Clear
        </button>
      </div>

      <div
        aria-live="polite"
        className={`min-h-[4.5rem] sm:min-h-[8rem] rounded-2xl flex flex-col items-center justify-center gap-2 sm:gap-4 p-3 sm:p-6 text-center ${
          verdict === 'yes' ? 'bg-green-600 text-white' : verdict === 'no' ? 'bg-amber-100 text-amber-900' : 'bg-gray-50 text-gray-500'
        }`}
      >
        {verdict === null && <p className="text-xl">{words ? 'Is it a word?' : 'Loading words…'}</p>}
        {verdict === null && words && !text && (
          <p className="text-lg">
            Or tap the microphone on your keyboard and say
            <br />
            “Play dog, D is double letter”
            <br />
            Or type do(x3)g for a triple O, dog x3 for a triple word
          </p>
        )}
        {verdict === 'yes' && (
          <>
            <div className="flex items-baseline justify-center gap-4 sm:gap-8">
              <p className="text-4xl sm:text-7xl font-extrabold">Yes</p>
              <p className="text-3xl sm:text-5xl font-bold">{points} {points === 1 ? 'point' : 'points'}</p>
            </div>
            {allowedWords().includes(word) && (
              <p className="text-lg">
                Allowed by you.{' '}
                <button onClick={() => setAllowed(false)} className="underline p-2">Undo</button>
              </p>
            )}
          </>
        )}
        {verdict === 'no' && (
          <>
            <p className="text-2xl sm:text-5xl font-extrabold">Not in our list</p>
            <p className="sm:text-lg">Merriam-Webster has the final say.</p>
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              <a
                href={lookupUrl(word)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl bg-amber-900 text-white sm:text-lg font-medium"
              >
                Check Merriam-Webster
              </a>
              <button onClick={() => setAllowed(true)} className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl border-2 border-amber-900 sm:text-lg font-medium">
                Allow this word
              </button>
            </div>
          </>
        )}
      </div>

      {verdict && (
        <div className="space-y-3 sm:space-y-4">
          <p className="text-center text-sm sm:text-base text-gray-600">Tap a tile for double, triple or blank.</p>
          {missed && paused && (
            <p className="text-center text-lg text-amber-800">I couldn't place a bonus. Tap a tile to set it.</p>
          )}
          <div className="flex flex-wrap justify-center gap-1 sm:gap-2">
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
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            <button
              onClick={() => setPlay({ ...play, wordMultiplier: wordMultiplier === 1 ? 2 : wordMultiplier === 2 ? 3 : 1 })}
              className={`px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:text-lg font-medium touch-manipulation ${wordMultiplier > 1 ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-800'}`}
            >
              Word ×{wordMultiplier}
            </button>
            <button
              onClick={() => setPlay({ ...play, bingo: !bingo })}
              aria-pressed={bingo}
              className={`px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:text-lg font-medium touch-manipulation ${bingo ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-800'}`}
            >
              Used all 7 tiles +50
            </button>
          </div>
        </div>
      )}

      {verdict === 'yes' && (
        <p className="text-center">
          <a href={lookupUrl(word)} target="_blank" rel="noreferrer" className="text-blue-700 underline text-lg p-2">
            Look it up in Merriam-Webster
          </a>
        </p>
      )}
    </div>
  );
};

export default WordChecker;
