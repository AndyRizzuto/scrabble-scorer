import React from 'react';

// Filled in by vite.config.ts when the app is built
declare const __BUILT_AT__: string;
declare const __COMMIT__: string;

// Shows which copy is running, because a saved offline copy can be out of date
const Version: React.FC = () => (
  <p className="mt-2 text-center text-xs text-gray-500">
    Version {new Date(__BUILT_AT__).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {__COMMIT__}
  </p>
);

export default Version;
