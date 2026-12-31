import './src/index.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import Version from './src/components/Version';
import WordChecker from './src/components/WordChecker';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <main className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-2 sm:p-8">
    <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-4 sm:p-8">
      <h1>
        <img src="logo.svg" alt="SKOREBORED" className="h-10 sm:h-16 mx-auto mb-3 sm:mb-6" />
      </h1>
      <WordChecker />
    </div>
    <Version />
  </main>
);
