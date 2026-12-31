import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { reloadApp, watchForUpdate } from '../utils/appUpdate';
import WordChecker from './WordChecker';

vi.mock('../utils/appUpdate', () => ({ reloadApp: vi.fn(), watchForUpdate: vi.fn(() => () => {}) }));

const updateArrives = () => act(() => vi.mocked(watchForUpdate).mock.calls[0][0]());
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const type = (value: string) => fireEvent.change(screen.getByLabelText('Word to check'), { target: { value } });

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => 'cat\ndog\n' })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('switches to a new version while the box is empty', async () => {
  render(<WordChecker />);
  await wait(5000);
  expect(reloadApp).not.toHaveBeenCalled();
  updateArrives();
  await wait(2500);
  expect(reloadApp).toHaveBeenCalledTimes(1);
});

it('never interrupts a play, or typing right after Clear', async () => {
  render(<WordChecker />);
  type('dog');
  updateArrives();
  await wait(60000);
  fireEvent.click(screen.getByText('Clear'));
  await wait(1000);
  type('c');
  await wait(60000);
  expect(reloadApp).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Clear'));
  await wait(2500);
  expect(reloadApp).toHaveBeenCalledTimes(1);
});

it('waits while the help is open', async () => {
  render(<WordChecker />);
  await wait(100);
  fireEvent.click(screen.getByLabelText('What you can say'));
  updateArrives();
  await wait(60000);
  expect(reloadApp).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText('Close'));
  await wait(2500);
  expect(reloadApp).toHaveBeenCalledTimes(1);
});
