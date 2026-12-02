import { useEffect, useState } from 'react';
import { api, brl, toCents } from '../api';

export default function Products() {
  const [editId, setEditId] = useState<string | null>(null); const [items, setItems] = useState<any[]>([]); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', sku: '', cost: '', price: '', minStock: '0', kind: 'product' });
  const load = () => api('/products').then(setItems).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api(editId ? '/products/' + editId : '/products', { method: editId ? 'PUT' : 'POST', body: { name: f.name, sku: f.sku || undefined, kind: f.kind,
      costCents: toCents(f.cost), priceCents: toCents(f.price), minStock: parseInt(f.minStock) || 0 } });
      setF({ name: '', sku: '', cost: '', price: '', minStock: '0', kind: 'product' }); setEditId(null); load(); } catch (x: any) { setErr(x.message); }
  }
  async function restock(p: any) {
    const q = parseInt(prompt(`Quantas unidades de "${p.name}" entraram no estoque?`) || '0');
    if (!q) return; try { await api(`/products/${p._id}/stock`, { method: 'POST', body: { qty: q, type: 'in', reason: 'Entrada de mercadoria' } }); load(); } catch (x: any) { setErr(x.message); }
  }
  const fmt = (c: number) => (c / 100).toFixed(2).replace('.', ',');
  const edit = (p: any) => { setEditId(p._id); setF({ name: p.name, sku: p.sku || '', cost: fmt(p.costCents), price: fmt(p.priceCents), minStock: String(p.minStock), kind: p.kind }); window.scrollTo({ top: 0 }); };
  const margin = (c: string, p: string) => { const pr = toCents(p), co = toCents(c); return pr ? (((pr - co) / pr) * 100).toFixed(1) + '%' : '—'; };
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Produtos e serviços</h1>
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-6">
        <div className="sm:col-span-2"><label className="label" htmlFor="pn">Nome</label><input id="pn" className="field" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="ps">Código (SKU)</label><input id="ps" className="field" value={f.sku} onChange={set('sku')} /></div>
        <div><label className="label" htmlFor="pc">Custo (R$)</label><input id="pc" inputMode="decimal" className="field" value={f.cost} onChange={set('cost')} /></div>
        <div><label className="label" htmlFor="pp">Preço (R$)</label><input id="pp" inputMode="decimal" className="field" required value={f.price} onChange={set('price')} />
          <span className="text-xs text-cost">Margem: {margin(f.cost, f.price)}</span></div>
        <div><label className="label" htmlFor="pk">Tipo</label><select id="pk" className="field" value={f.kind} onChange={set('kind')}><option value="product">Produto</option><option value="service">Serviço</option></select></div>
        <div className="sm:col-span-6"><button className="btn">{editId ? 'Salvar alterações' : 'Salvar produto'}</button>
          {editId && <button type="button" className="btn-ghost ml-2" onClick={() => { setEditId(null); setF({ name: '', sku: '', cost: '', price: '', minStock: '0', kind: 'product' }); }}>Cancelar edição</button>}</div>
      </form>
      {err && <p role="alert" className="text-sm text-loss">{err}</p>}
      {items.length === 0 ? <p className="text-sm text-cost">Nenhum produto ainda. Cadastre o primeiro acima para poder registrar vendas.</p> : (
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="border-b border-line text-cost"><tr><th className="py-2 pr-4 font-medium">Produto</th><th className="pr-4 font-medium">Custo</th><th className="pr-4 font-medium">Preço</th><th className="pr-4 font-medium">Margem</th><th className="pr-4 font-medium">Estoque</th><th /></tr></thead>
          <tbody>{items.map(p => <tr key={p._id} className="border-b border-line">
            <td className="py-2 pr-4">{p.name}{p.sku && <span className="ml-2 text-cost">{p.sku}</span>}</td>
            <td className="pr-4">{brl(p.costCents)}</td><td className="pr-4">{brl(p.priceCents)}</td>
            <td className={`pr-4 ${p.marginPct < 0 ? 'text-loss' : ''}`}>{p.marginPct}%</td>
            <td className={`pr-4 ${p.lowStock ? 'font-medium text-loss' : ''}`}>{p.kind === 'service' ? '—' : p.stock}{p.lowStock && ' (baixo)'}</td>
            <td className="space-x-2 text-right"><button className="btn-ghost" onClick={() => edit(p)}>Editar</button>{p.kind === 'product' && <button className="btn-ghost" onClick={() => restock(p)}>Dar entrada</button>}</td></tr>)}</tbody>
        </table></div>)}
    </div>);
}
