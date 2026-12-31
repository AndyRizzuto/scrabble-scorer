import React from 'react';
import { PHRASES, SHORTHAND } from '../utils/phrases';

const SayHelp: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-10 bg-black/50 overflow-y-auto p-2 sm:p-8"
    onClick={e => e.target === e.currentTarget && onClose()}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="say-help-title"
      onKeyDown={e => e.key === 'Escape' && onClose()}
      className="max-w-2xl mx-auto bg-white rounded-2xl p-4 sm:p-8 space-y-3 sm:space-y-4 text-gray-800"
    >
      <div className="flex items-center justify-between">
        <h2 id="say-help-title" className="text-2xl font-bold">What you can say</h2>
        <button autoFocus onClick={onClose} aria-label="Close" className="w-12 h-12 rounded-xl bg-gray-200 text-xl">
          ✕
        </button>
      </div>
      <p className="text-gray-600">Tap the microphone on your keyboard, then:</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:gap-y-3 sm:text-lg">
        {PHRASES.map(({ label, say }) => (
          <React.Fragment key={say}>
            <dt className="text-gray-600">{label}</dt>
            <dd className="font-medium">“{say}”</dd>
          </React.Fragment>
        ))}
      </dl>
      <h3 className="text-xl font-bold pt-2">Or type it</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:gap-y-3 sm:text-lg">
        {SHORTHAND.map(({ label, say }) => (
          <React.Fragment key={say}>
            <dt className="text-gray-600">{label}</dt>
            <dd className="font-mono">{say}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  </div>
);

export default SayHelp;
