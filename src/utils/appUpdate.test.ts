import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { watchForUpdate } from './appUpdate';

const setServiceWorker = (value: unknown) =>
  Object.defineProperty(navigator, 'serviceWorker', { value, configurable: true });

describe('watchForUpdate', () => {
  const update = vi.fn(async () => {});
  let worker: EventTarget & { controller?: unknown; getRegistration?: unknown };

  beforeEach(() => {
    update.mockReset().mockResolvedValue(undefined);
    worker = Object.assign(new EventTarget(), { controller: {}, getRegistration: async () => ({ update }) });
    setServiceWorker(worker);
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('reports a new version once it has taken over', () => {
    const onReady = vi.fn();
    const stop = watchForUpdate(onReady);
    expect(onReady).not.toHaveBeenCalled();
    worker.dispatchEvent(new Event('controllerchange'));
    expect(onReady).toHaveBeenCalledTimes(1);
    stop();
    worker.dispatchEvent(new Event('controllerchange'));
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('ignores the very first install, which is not an update', () => {
    worker.controller = null;
    const onReady = vi.fn();
    const stop = watchForUpdate(onReady);
    worker.dispatchEvent(new Event('controllerchange'));
    expect(onReady).not.toHaveBeenCalled();
    stop();
  });

  it('looks for a new version when the app is brought back, even if offline', async () => {
    update.mockRejectedValue(new Error('offline'));
    const stop = watchForUpdate(() => {});
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    stop();
  });

  it('does nothing in browsers without service workers', () => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    expect(() => watchForUpdate(() => {})()).not.toThrow();
  });
});
