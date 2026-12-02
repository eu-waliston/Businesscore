import { describe, expect, it } from 'vitest';
import { suggestPrice } from '../src/shared/pricing';
describe('suggestPrice', () => {
  it('30% de margem sobre o preço', () => expect(suggestPrice({ costCents: 7000, taxPct: 0, feePct: 0, opexPct: 0, marginPct: 30 }).priceCents).toBe(10000));
  it('o lucro cobre a margem pedida', () => { const r = suggestPrice({ costCents: 4000, taxPct: 6, feePct: 3, opexPct: 5, marginPct: 20 }); expect(r.profitCents / r.priceCents).toBeGreaterThanOrEqual(0.2 - 0.001); });
  it('recusa percentuais >= 100', () => expect(() => suggestPrice({ costCents: 100, taxPct: 50, feePct: 30, opexPct: 10, marginPct: 10 })).toThrow());
});
