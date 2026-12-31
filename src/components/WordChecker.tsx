import React, { useCallback, useEffect, useRef, useState } from 'react';
import { reloadApp, watchForUpdate } from '../utils/appUpdate';
import { allowedWords, allowWord, disallowWord, loadWords, lookupUrl } from '../utils/dictionary';
import { parsePlays, type Play } from '../utils/parsePlay';
import { calculateBonusPoints } from '../utils/scoring';
import SayHelp from './SayHelp';
import WordRow, { BONUS_BUTTON, buttonColors } from './WordRow';

// How long to wait after the last letter before saying no
const TYPING_PAUSE_MS = 600;
// How long the box must be empty before switching to a new version
const UPDATE_IDLE_MS = 2000;

const BINGO_POINTS = 50;

const samePlay = (a?: Play, b?: Play) => JSON.stringify(a) === JSON.stringify(b);

const WordChecker: React.FC = () => {
  const [words, setWords] = useState<Set<string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [plays, setPlays] = useState(() => parsePlays(''));
  const [bingo, setBingo] = useState(false); // once per play, however many words it makes
  const [helpOpen, setHelpOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const helpRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(() => {
    setFailed(false);
    loadWords().then(setWords, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  useEffect(() => watchForUpdate(() => setUpdateReady(true)), []);
  useEffect(() => {
    if (!updateReady || text || helpOpen) return;
    const timer = setTimeout(reloadApp, UPDATE_IDLE_MS);
    return () => clearTimeout(timer);
  }, [updateReady, text, helpOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setPaused(true), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  // The text stays exactly as typed: changing it mid-sentence can interrupt dictation
  const updateText = (value: string) => {
    const before = parsePlays(text);
    const after = parsePlays(value);
    setText(value);
    // Keep bonuses set by tapping on words that haven't changed
    setPlays(after.map((play, i) => (samePlay(play, before[i]) ? plays[i] : play)));
    if (!samePlay(after[0], before[0]) || after.some(p => p.bingo) !== before.some(p => p.bingo)) {
      setBingo(after.some(p => p.bingo));
    }
    setPaused(false);
  };

  const clear = () => {
    updateText('');
    inputRef.current?.focus();
  };

  const addWord = () => {
    if (!/\+\s*$/.test(text)) updateText(`${text.trimEnd()} + `);
    inputRef.current?.focus();
  };

  const closeHelp = () => {
    setHelpOpen(false);
    helpRef.current?.focus();
  };

  const setAllowed = (word: string, allowed: boolean) => {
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

  const several = plays.length > 1;
  const playedWords = [...new Set(plays.map(play => play.word))];
  const missing = playedWords.filter(word => word.length > 1 && !words?.has(word));
  const unfinished = playedWords.some(word => word.length < 2);
  const verdict = !words ? null : missing.length ? (paused ? 'no' : null) : unfinished ? null : 'yes';
  const allowed = allowedWords().filter(word => playedWords.includes(word));
  const points =
    plays.reduce((sum, p) => sum + calculateBonusPoints(p.word, p.letterMultipliers, p.wordMultiplier), 0) +
    (bingo ? BINGO_POINTS : 0);

  return (
    <>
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
          className={`min-w-0 flex-1 px-4 py-2 sm:px-5 sm:py-4 ${/[^a-z]/i.test(text.trim()) ? 'text-xl' : 'text-3xl sm:text-5xl font-bold tracking-widest uppercase placeholder:normal-case'} rounded-xl border-2 border-gray-300 focus:border-blue-500 focus:outline-none placeholder:text-xl sm:placeholder:text-5xl placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400`}
        />
        <button onClick={clear} className="px-4 sm:px-6 rounded-xl bg-gray-200 text-gray-800 text-lg sm:text-xl font-medium active:bg-gray-300">
          Clear
        </button>
        <button
          ref={helpRef}
          onClick={() => setHelpOpen(true)}
          aria-label="What you can say"
          className="shrink-0 w-11 sm:w-16 rounded-xl bg-gray-200 text-gray-800 text-xl sm:text-2xl font-bold active:bg-gray-300"
        >
          ?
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
            Try saying “Play dog, D is double letter”
          </p>
        )}
        {verdict === 'yes' && (
          <>
            <div className="flex items-baseline justify-center gap-4 sm:gap-8">
              <p className="text-4xl sm:text-7xl font-extrabold">Yes</p>
              <p className="text-3xl sm:text-5xl font-bold">{points} {points === 1 ? 'point' : 'points'}</p>
            </div>
            {allowed.map(word => (
              <p key={word} className="text-lg">
                {several && `${word}: `}Allowed by you.{' '}
                <button onClick={() => setAllowed(word, false)} className="underline p-2">Undo</button>
              </p>
            ))}
          </>
        )}
        {verdict === 'no' && (
          <>
            {missing.map(word => (
              <div key={word} className="space-y-2 sm:space-y-3">
                <p className={`text-2xl font-extrabold ${several ? 'sm:text-3xl' : 'sm:text-5xl'}`}>
                  {several ? `${word} is not in our list` : 'Not in our list'}
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                  <a
                    href={lookupUrl(word)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl bg-amber-900 text-white sm:text-lg font-medium"
                  >
                    Check {several ? word : 'Merriam-Webster'}
                  </a>
                  <button
                    onClick={() => setAllowed(word, true)}
                    className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl border-2 border-amber-900 sm:text-lg font-medium"
                  >
                    Allow {several ? word : 'this word'}
                  </button>
                </div>
              </div>
            ))}
            <p className="sm:text-lg">Merriam-Webster has the final say.</p>
          </>
        )}
      </div>

      {(verdict || (several && words)) && (
        <div className="space-y-3 sm:space-y-4">
          <p className="text-center text-sm sm:text-base text-gray-600">Tap a tile for double, triple or blank.</p>
          {plays.some(play => play.missed) && paused && (
            <p className="text-center text-lg text-amber-800">I couldn't place a bonus. Tap a tile to set it.</p>
          )}
          {plays.map((play, i) => (
            <WordRow
              key={i}
              play={play}
              showPoints={several}
              onChange={changed => setPlays(plays.map((p, at) => (at === i ? changed : p)))}
            />
          ))}
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            <button onClick={addWord} className={`${BONUS_BUTTON} ${buttonColors(false)}`}>
              + Word
            </button>
            <button
              onClick={() => setBingo(!bingo)}
              aria-pressed={bingo}
              className={`${BONUS_BUTTON} ${buttonColors(bingo)}`}
            >
              Used all 7 tiles +50
            </button>
          </div>
        </div>
      )}

      {verdict === 'yes' && (
        <p className="text-center">
          {playedWords.map(word => (
            <a key={word} href={lookupUrl(word)} target="_blank" rel="noreferrer" className="inline-block text-blue-700 underline text-lg p-2">
              Look {several ? word : 'it'} up in Merriam-Webster
            </a>
          ))}
        </p>
      )}
    </div>
    {helpOpen && <SayHelp onClose={closeHelp} />}
    </>
  );
};

export default WordChecker;
