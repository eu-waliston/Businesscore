import { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, brl } from '../api';

export default function Dashboard() {
  const [range, setRange] = useState({ from: '', to: '' }); const [d, setD] = useState<any>(null); const [rows, setRows] = useState<any[]>([]); const [err, setErr] = useState('');
  useEffect(() => { const q = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]).toString();
    Promise.all([api('/reports/dashboard?' + q), api('/reports/profitability/products?' + q)])
      .then(([a, b]) => { setD(a); setRows(b); setErr(''); }).catch(e => setErr(e.message)); }, [range]);
  if (err) return <p role="alert" className="text-loss">{err}</p>;
  if (!d) return <p className="text-cost">Carregando resultado…</p>;
  const rev = d.revenueCents, cogs = rev - d.grossProfitCents, net = d.netResultCents;
  const pct = (v: number) => (rev ? Math.max(0, Math.min(100, (v / rev) * 100)) : 0);
  const parts = [['Custo dos produtos', cogs, 'bg-cost'], ['Despesas', d.expensesCents, 'bg-ink/70'], [net >= 0 ? 'Lucro' : 'Prejuízo', Math.abs(net), net >= 0 ? 'bg-gain' : 'bg-loss']] as const;
  return (
    <div className="space-y-10">
      <header><h1 className="text-2xl font-semibold">Resultado do período</h1>
        <p className="text-sm text-cost">{d.salesCount} vendas · margem líquida de {d.marginPct.toLocaleString('pt-BR')}%</p><div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label>De <input type="date" className="field ml-1 w-auto" value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} /></label>
          <label>Até <input type="date" className="field ml-1 w-auto" value={range.to} onChange={e => setRange({ ...range, to: e.target.value + (e.target.value ? 'T23:59:59' : '') })} /></label>
          {(range.from || range.to) && <button className="btn-ghost" onClick={() => setRange({ from: '', to: '' })}>Voltar ao mês atual</button>}</div></header>

      <section aria-label="Para onde foi cada real faturado">
        <p className="text-sm text-cost">Você faturou</p>
        <p className="text-4xl font-semibold">{brl(rev)}</p>
        <div className="mt-4 flex h-9 w-full overflow-hidden rounded border border-line bg-white" role="img"
          aria-label={`Custo ${brl(cogs)}, despesas ${brl(d.expensesCents)}, resultado ${brl(net)}`}>
          {parts.map(([l, v, c]) => <div key={l} className={c} style={{ width: `${pct(v)}%` }} title={`${l}: ${brl(v)}`} />)}
        </div>
        <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          {parts.map(([l, v, c]) => <div key={l} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-sm ${c}`} />
            <dt>{l}</dt><dd className="ml-auto font-medium">{brl(v)}</dd></div>)}
        </dl>
        {net < 0 && <p className="mt-2 text-sm text-loss">As despesas e os custos passaram do faturamento neste período.</p>}
      </section>

      <section className="grid gap-x-12 gap-y-3 border-t border-line pt-6 sm:grid-cols-2">
        {[['Saldo em caixa (recebido − pago)', d.cashBalanceCents], ['A receber', d.receivablePendingCents], ['A pagar', d.payablePendingCents], ['Lucro bruto', d.grossProfitCents]].map(([l, v]) =>
          <div key={l as string} className="flex justify-between border-b border-line pb-2 text-sm"><span>{l}</span><strong>{brl(v as number)}</strong></div>)}
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="mb-1 text-lg font-semibold">Lucro por produto</h2>
        {rows.length === 0 ? <p className="text-sm text-cost">Registre a primeira venda para ver quais produtos mais rendem.</p> : (
          <div className="h-64" role="img" aria-label="Gráfico de lucro por produto">
            <ResponsiveContainer><BarChart data={rows.map(r => ({ name: r.name, lucro: r.profit / 100 }))} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" tickFormatter={v => `R$ ${v}`} fontSize={12} /><YAxis type="category" dataKey="name" width={110} fontSize={12} />
              <Tooltip formatter={(v: number) => brl(v * 100)} />
              <Bar dataKey="lucro">{rows.map((r, i) => <Cell key={i} fill={r.profit >= 0 ? '#0E6B68' : '#B3412E'} />)}</Bar>
            </BarChart></ResponsiveContainer></div>)}
      </section>
    </div>);
}
