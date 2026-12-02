export interface PriceInput { costCents: number; taxPct: number; feePct: number; opexPct: number; marginPct: number }
// Preço = custo / (1 − soma dos percentuais sobre o preço). Arredonda para cima, nunca abaixo da margem pedida.
export function suggestPrice(i: PriceInput) {
  const pct = i.taxPct + i.feePct + i.opexPct + i.marginPct;
  if (pct >= 100) throw new RangeError('A soma dos percentuais deve ser menor que 100%');
  const priceCents = Math.ceil((i.costCents * 100) / (100 - pct) - 1e-9);
  const of = (p: number) => Math.round((priceCents * p) / 100);
  const taxCents = of(i.taxPct), feeCents = of(i.feePct), opexCents = of(i.opexPct);
  return { priceCents, taxCents, feeCents, opexCents, profitCents: priceCents - i.costCents - taxCents - feeCents - opexCents };
}
