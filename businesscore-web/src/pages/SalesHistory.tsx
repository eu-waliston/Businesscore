import { useEffect, useState } from 'react';
import { api, brl } from '../api';

export default function SalesHistory() {
  const [sales, setSales] = useState<any[] | null>(null); const [err, setErr] = useState('');
  const load = () => api('/sales').then(setSales).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  async function cancel(s: any) {
    if (!confirm(`Cancelar a venda de ${brl(s.totalCents)}? O estoque volta e as parcelas pendentes são canceladas.`)) return;
    try { await api(`/sales/${s._id}/cancel`, { method: 'POST' }); load(); } catch (x: any) { setErr(x.message); }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Histórico de vendas</h1>
      {err && <p role="alert" className="text-sm text-loss">{err}</p>}
      {sales && sales.length === 0 && <p className="text-sm text-cost">Nenhuma venda registrada ainda.</p>}
      {sales && sales.length > 0 && (
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="border-b border-line text-cost"><tr><th className="py-2 pr-4 font-medium">Data</th><th className="pr-4 font-medium">Cliente</th><th className="pr-4 font-medium">Itens</th><th className="pr-4 font-medium">Total</th><th className="pr-4 font-medium">Lucro bruto</th><th /></tr></thead>
          <tbody>{sales.map(s => <tr key={s._id} className={`border-b border-line ${s.status === 'canceled' ? 'text-cost line-through' : ''}`}>
            <td className="py-2 pr-4">{new Date(s.createdAt).toLocaleDateString('pt-BR')}</td><td className="pr-4">{s.customerName || '—'}</td>
            <td className="pr-4">{s.items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')}</td><td className="pr-4">{brl(s.totalCents)}</td>
            <td className="pr-4">{brl(s.totalCents - s.costCents)}</td>
            <td className="text-right">{s.status === 'completed' ? <button className="btn-ghost" onClick={() => cancel(s)}>Cancelar</button> : <span className="no-underline">Cancelada</span>}</td></tr>)}</tbody>
        </table></div>)}
    </div>);
}
