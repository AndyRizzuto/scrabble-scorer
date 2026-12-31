import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import Version from './Version';

it('shows when this copy was built and its commit', () => {
  render(<Version />);
  expect(screen.getByText(/^Version [A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2}\s[AP]M · ([0-9a-f]{7,}|unknown)$/)).toBeTruthy();
});
