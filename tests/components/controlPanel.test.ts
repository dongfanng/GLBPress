import { expect, it } from 'vitest';
import { clampSimplificationError } from '../../src/components/ControlPanel';

it('clamps invalid simplification errors', () => {
  expect(clampSimplificationError('-1')).toBe(0);
  expect(clampSimplificationError('2')).toBe(1);
  expect(clampSimplificationError('invalid')).toBe(0);
  expect(clampSimplificationError('0.25')).toBe(0.25);
});
