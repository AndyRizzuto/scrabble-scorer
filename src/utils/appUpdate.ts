// The app is saved for offline use, so an update downloads in the background
// while the old version is still on screen.

// Calls onReady when a new version is ready to show. Returns a function that stops watching.
export const watchForUpdate = (onReady: () => void) => {
  const worker = navigator.serviceWorker;
  // Without a controller this is the first visit, which already shows the latest version
  if (!worker?.controller) return () => {};

  // A home-screen app can stay open for days, so look again whenever it's brought back
  const check = async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      await (await worker.getRegistration())?.update();
    } catch {
      // Offline: try again next time
    }
  };

  worker.addEventListener('controllerchange', onReady);
  document.addEventListener('visibilitychange', check);
  return () => {
    worker.removeEventListener('controllerchange', onReady);
    document.removeEventListener('visibilitychange', check);
  };
};

export const reloadApp = () => window.location.reload();
