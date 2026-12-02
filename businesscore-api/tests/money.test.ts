import { describe, expect, it } from 'vitest';
import { splitInstallments } from '../src/shared/money';
describe('splitInstallments', () => {
  it('soma exatamente o total', () => { const p = splitInstallments(10000, 3); expect(p).toEqual([3333, 3333, 3334]); expect(p.reduce((a, b) => a + b)).toBe(10000); });
  it('parcela única', () => expect(splitInstallments(990, 1)).toEqual([990]));
});
