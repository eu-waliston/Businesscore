import { useEffect, useState } from 'react';
import { api, brl, toCents } from '../api';

const monthLabel = (k: string) => new Date(k + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const day = (d: string) => new Date(d).toLocaleDateString('pt-BR');
const overdue = (x: any) => x.status === 'pending' && new Date(x.dueDate) < new Date(new Date().toDateString());

function Bills({ title, rows, onPay, name }: { title: string; rows: any[]; onPay: (x: any) => void; name: (x: any) => string }) {
  const open = rows.filter(x => x.status === 'pending');
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{title} <span className="text-sm font-normal text-cost">{brl(open.reduce((s, x) => s + x.amountCents, 0))} em aberto</span></h2>
      {rows.length === 0 ? <p className="text-sm text-cost">Nada por aqui ainda.</p> : (
        <ul className="divide-y divide-line text-sm">{rows.filter(x => x.status !== 'canceled').slice(0, 30).map(x => (
          <li key={x._id} className="flex items-center gap-3 py-2">
            <span className="flex-1">{name(x)}<span className={`ml-2 ${overdue(x) ? 'font-medium text-loss' : 'text-cost'}`}>{overdue(x) ? 'Venceu em ' : 'Vence em '}{day(x.dueDate)}</span></span>
            <strong className={x.status === 'paid' ? 'text-cost' : ''}>{brl(x.amountCents)}</strong>
            {x.status === 'pending' ? <button className="btn-ghost" onClick={() => onPay(x)}>Dar baixa</button> : <span className="w-20 text-right text-cost">Pago</span>}</li>))}</ul>)}
    </section>);
}

export default function Finance() {
  const [recv, setRecv] = useState<any[]>([]); const [exp, setExp] = useState<any[]>([]); const [cf, setCf] = useState<any>(null); const [err, setErr] = useState('');
  const [f, setF] = useState({ description: '', amount: '', dueDate: '', type: 'variable', category: 'operacional', installments: 1 });
  const load = () => Promise.all([api('/sales/receivables'), api('/expenses'), api('/reports/cashflow')])
    .then(([a, b, c]) => { setRecv(a); setExp(b); setCf(c); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const act = (p: string) => async (x: any) => { try { await api(p.replace(':id', x._id), { method: 'POST' }); setErr(''); load(); } catch (e: any) { setErr(e.message); } };
  async function addExpense(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/expenses', { method: 'POST', body: { description: f.description, amountCents: toCents(f.amount), dueDate: f.dueDate, type: f.type, category: f.category, installments: f.installments } });
      setF({ ...f, description: '', amount: '', installments: 1 }); load(); } catch (x: any) { setErr(x.message); }
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  if (!cf) return <p className="text-cost">Carregando financeiro…</p>;
  return (
    <div className="space-y-10">
      <header><h1 className="text-2xl font-semibold">Financeiro</h1>
        <p className="text-sm text-cost">Saldo em caixa hoje</p><p className={`text-3xl font-semibold ${cf.balanceCents < 0 ? 'text-loss' : ''}`}>{brl(cf.balanceCents)}</p></header>
      {err && <p role="alert" className="text-sm text-loss">{err}</p>}

      <section>
        <h2 className="mb-1 text-lg font-semibold">Previsão de caixa</h2>
        <p className="mb-2 text-sm text-cost">Estimativa com base nas contas em aberto. Não é dinheiro já movimentado.</p>
        {cf.forecast.length === 0 ? <p className="text-sm text-cost">Sem contas em aberto para projetar.</p> : (
          <table className="w-full text-left text-sm"><thead className="border-b border-line text-cost"><tr><th className="py-2 font-medium">Mês</th><th className="font-medium">Entra</th><th className="font-medium">Sai</th><th className="font-medium">Saldo previsto</th></tr></thead>
            <tbody>{cf.forecast.map((m: any) => <tr key={m.month} className="border-b border-line"><td className="py-2 capitalize">{monthLabel(m.month)}</td>
              <td className="text-gain">{brl(m.inCents)}</td><td>{brl(m.outCents)}</td><td className={m.projectedBalanceCents < 0 ? 'font-medium text-loss' : ''}>{brl(m.projectedBalanceCents)}</td></tr>)}</tbody></table>)}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <Bills title="A receber" rows={recv} onPay={act('/sales/receivables/:id/pay')} name={x => `${x.saleId?.customerName || 'Venda'} (parcela ${x.number})`} />
        <Bills title="A pagar" rows={exp} onPay={act('/expenses/:id/pay')} name={x => x.description} />
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Registrar despesa</h2>
        <form onSubmit={addExpense} className="grid gap-3 sm:grid-cols-6">
          <div className="sm:col-span-2"><label className="label" htmlFor="ed">Descrição</label><input id="ed" className="field" required value={f.description} onChange={set('description')} /></div>
          <div><label className="label" htmlFor="ea">Valor (R$)</label><input id="ea" inputMode="decimal" className="field" required value={f.amount} onChange={set('amount')} /></div>
          <div><label className="label" htmlFor="ev">Vencimento</label><input id="ev" type="date" className="field" required value={f.dueDate} onChange={set('dueDate')} /></div>
          <div><label className="label" htmlFor="et">Tipo</label><select id="et" className="field" value={f.type} onChange={set('type')}><option value="variable">Variável</option><option value="fixed">Fixa</option></select></div>
          <div><label className="label" htmlFor="ei">Parcelas</label><input id="ei" type="number" min={1} max={60} className="field" value={f.installments} onChange={e => setF({ ...f, installments: Math.max(1, parseInt(e.target.value) || 1) })} /></div>
          <div className="sm:col-span-6"><label className="label" htmlFor="ec">Categoria</label>
            <select id="ec" className="field sm:max-w-xs" value={f.category} onChange={set('category')}>{['operacional', 'administrativa', 'comercial', 'logística', 'impostos e taxas', 'salários e encargos'].map(c => <option key={c}>{c}</option>)}</select></div>
          <div className="sm:col-span-6"><button className="btn">Salvar despesa</button></div>
        </form>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Extrato de caixa</h2>
        {cf.movements.length === 0 ? <p className="text-sm text-cost">Quando você der baixa em uma conta, o movimento aparece aqui.</p> : (
          <ul className="divide-y divide-line text-sm">{cf.movements.map((m: any, i: number) => <li key={i} className="flex gap-3 py-2">
            <span className="w-24 text-cost">{day(m.date)}</span><span className="flex-1">{m.description}</span>
            <strong className={m.type === 'in' ? 'text-gain' : 'text-loss'}>{m.type === 'in' ? '+' : '−'} {brl(m.amountCents)}</strong></li>)}</ul>)}
      </section>
    </div>);
}
