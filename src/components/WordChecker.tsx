import React, { useCallback, useEffect, useRef, useState } from 'react';
import { allowedWords, allowWord, disallowWord, loadWords, lookupUrl } from '../utils/dictionary';
import { calculateWordValue } from '../utils/scoring';

// How long to wait after the last letter before saying no
const TYPING_PAUSE_MS = 600;

const WordChecker: React.FC = () => {
  const [words, setWords] = useState<Set<string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [word, setWord] = useState('');
  const [paused, setPaused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setFailed(false);
    loadWords().then(setWords, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    setPaused(false);
    const timer = setTimeout(() => setPaused(true), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [word]);

  const clear = () => {
    setWord('');
    inputRef.current?.focus();
  };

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
  const points = calculateWordValue(word);

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <input
          ref={inputRef}
          aria-label="Word to check"
          value={word}
          onChange={e => setWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
          placeholder="Type a word"
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className="min-w-0 flex-1 px-5 py-4 text-3xl sm:text-5xl font-bold tracking-widest rounded-xl border-2 border-gray-300 focus:border-blue-500 focus:outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400"
        />
        <button onClick={clear} className="px-6 rounded-xl bg-gray-200 text-gray-800 text-xl font-medium active:bg-gray-300">
          Clear
        </button>
      </div>

      <div
        aria-live="polite"
        className={`min-h-[18rem] rounded-2xl flex flex-col items-center justify-center gap-4 p-6 text-center ${
          verdict === 'yes' ? 'bg-green-600 text-white' : verdict === 'no' ? 'bg-amber-100 text-amber-900' : 'bg-gray-50 text-gray-500'
        }`}
      >
        {verdict === null && <p className="text-xl">{words ? 'Is it a word?' : 'Loading words…'}</p>}
        {verdict === 'yes' && (
          <>
            <p className="text-7xl sm:text-8xl font-extrabold">Yes</p>
            <p className="text-2xl">{points} {points === 1 ? 'point' : 'points'} before bonuses</p>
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
            <p className="text-4xl sm:text-5xl font-extrabold">Not in our list</p>
            <p className="text-lg">Merriam-Webster has the final say.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={lookupUrl(word)}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-xl bg-amber-900 text-white text-lg font-medium"
              >
                Check Merriam-Webster
              </a>
              <button onClick={() => setAllowed(true)} className="px-6 py-3 rounded-xl border-2 border-amber-900 text-lg font-medium">
                Allow this word
              </button>
            </div>
          </>
        )}
      </div>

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
