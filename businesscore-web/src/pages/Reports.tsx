import { useEffect, useState } from 'react';
import { api, brl } from '../api';

export default function Reports() {
  const [range, setRange] = useState({ from: '', to: '' }); const [d, setD] = useState<any>(null); const [err, setErr] = useState('');
  useEffect(() => { const q = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]).toString();
    api('/reports/dre?' + q).then(x => { setD(x); setErr(''); }).catch(e => setErr(e.message)); }, [range]);
  if (err) return <p role="alert" className="text-loss">{err}</p>;
  if (!d) return <p className="text-cost">Carregando DRE…</p>;
  const lines: [string, number, 'total' | 'sub' | 'line'][] = [
    ['Receita bruta', d.grossRevenueCents, 'line'], ['(−) Descontos', -d.discountsCents, 'line'], ['Receita líquida', d.netRevenueCents, 'total'],
    ['(−) Custo das mercadorias vendidas', -d.cogsCents, 'line'], ['Lucro bruto', d.grossProfitCents, 'total'],
    ...d.expensesByCategory.map((c: any): [string, number, 'sub'] => [`(−) Despesas · ${c.category}`, -c.amountCents, 'sub']),
    ['Resultado líquido', d.netResultCents, 'total']];
  const csv = () => {
    const rows = [['Linha', 'Valor (R$)'], ...lines.map(([l, v]) => [l, (v / 100).toFixed(2).replace('.', ',')])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'dre.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">DRE · Demonstrativo de Resultado</h1>
      <p className="text-sm text-cost">{new Date(d.period.from).toLocaleDateString('pt-BR')} a {new Date(d.period.to).toLocaleDateString('pt-BR')}</p>
      <div className="no-print flex flex-wrap items-center gap-3 text-sm">
        <label>De <input type="date" className="field ml-1 w-auto" value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} /></label>
        <label>Até <input type="date" className="field ml-1 w-auto" value={range.to} onChange={e => setRange({ ...range, to: e.target.value + (e.target.value ? 'T23:59:59' : '') })} /></label>
        <button className="btn-ghost" onClick={csv}>Exportar para Excel</button><button className="btn-ghost" onClick={() => window.print()}>Salvar em PDF</button>
      </div>
      <table className="w-full text-sm"><tbody>{lines.map(([l, v, t], i) => (
        <tr key={i} className={`border-b border-line ${t === 'total' ? 'font-semibold' : ''}`}>
          <td className={`py-2 ${t === 'sub' ? 'pl-6 text-cost' : ''}`}>{l}</td>
          <td className={`text-right ${t === 'total' && v < 0 ? 'text-loss' : ''}`}>{brl(v)}</td></tr>))}</tbody></table>
      <p className="no-print text-xs text-cost">Compras de mercadoria não entram como despesa: o custo aparece em “custo das mercadorias vendidas” quando a venda acontece. Em “Salvar em PDF”, escolha “Salvar como PDF” na janela de impressão.</p>
    </div>);
}
