// Divide em parcelas inteiras (centavos); a última absorve o resto, somando exatamente o total.
export function splitInstallments(total: number, n: number): number[] {
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? total - base * (n - 1) : base));
}
