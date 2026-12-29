import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import TileGrid from './TileGrid';
import { validateWord } from '../../utils/scoring';
jest.mock('../../utils/scoring', () => ({
  ...jest.requireActual('../../utils/scoring'),
  validateWord: jest.fn(async (word) => ({ word, valid: true })),
}));

describe('TileGrid - Complete Turn Button', () => {
  const baseProps = {
    onAddWord: jest.fn(),
    onClear: jest.fn(),
    onCompleteTurn: jest.fn(),
    currentTurnWords: [],
    // ...other required props with sensible defaults
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const typeWord = (word: string) =>
    word.split('').forEach((letter, i) =>
      fireEvent.change(screen.getAllByRole('textbox')[i], { target: { value: letter } })
    );
  const completeBtn = () => screen.getByText(/complete turn/i).closest('button')!;

  it('disables Complete Turn if input is not empty and not valid', async () => {
    (validateWord as jest.Mock).mockImplementation(async (word: string) => ({ word, valid: false }));
    render(<TileGrid {...baseProps} currentTurnWords={[{ word: 'CAT', points: 5 }]} />);
    expect(completeBtn().disabled).toBe(false);
    typeWord('ZZZ');
    await waitFor(() => expect(screen.queryByText('Checking word...')).toBeNull());
    expect(completeBtn().disabled).toBe(true);
  });

  it('completes the turn with the current valid word', async () => {
    (validateWord as jest.Mock).mockImplementation(async (word: string) => ({ word, valid: true }));
    const onAddWordAndCompleteTurn = jest.fn();
    render(<TileGrid {...baseProps} onAddWordAndCompleteTurn={onAddWordAndCompleteTurn} />);
    typeWord('TEST');
    await waitFor(() => expect(completeBtn().disabled).toBe(false));
    fireEvent.click(completeBtn());
    expect(onAddWordAndCompleteTurn).toHaveBeenCalledWith('TEST', 4, expect.objectContaining({ basePoints: 4 }));
  });

  it('completes turn if input is empty and shelf is not empty', () => {
    const onCompleteTurn = jest.fn();
    render(
      <TileGrid
        {...baseProps}
        onCompleteTurn={onCompleteTurn}
        currentTurnWords={[{ word: 'TEST', points: 10 }]}
      />
    );
    // Input is empty, shelf has words
    const completeBtn = screen.getByText(/complete turn/i).closest('button');
    fireEvent.click(completeBtn!);
    expect(onCompleteTurn).toHaveBeenCalled();
  });

  // Add more tests for edge cases as needed
});
