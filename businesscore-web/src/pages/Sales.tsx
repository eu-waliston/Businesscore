import { useEffect, useState } from 'react';
import { api, brl, toCents } from '../api';

interface Line { productId: string; qty: number }
export default function Sales() {
  const [products, setProducts] = useState<any[]>([]);
  const [lines, setLines] = useState<Line[]>([{ productId: '', qty: 1 }]);
  const [customer, setCustomer] = useState(''); const [discount, setDiscount] = useState('');
  const [method, setMethod] = useState('pix'); const [inst, setInst] = useState(1); const [paidNow, setPaidNow] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID()); // evita venda duplicada em duplo clique
  const load = () => api('/products').then(setProducts);
  useEffect(() => { load(); }, []);
  const price = (id: string) => products.find(p => p._id === id)?.priceCents ?? 0;
  const gross = lines.reduce((s, l) => s + price(l.productId) * l.qty, 0);
  const total = Math.max(0, gross - toCents(discount));
  const upd = (i: number, v: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...v } : l)));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      await api('/sales', { method: 'POST', body: { customerName: customer || undefined, items: lines.filter(l => l.productId),
        discountCents: toCents(discount), paymentMethod: method, installments: inst, paidNow, idempotencyKey: key } });
      setMsg({ ok: true, t: `Venda registrada: ${brl(total)}. Estoque e contas a receber atualizados.` });
      setLines([{ productId: '', qty: 1 }]); setCustomer(''); setDiscount(''); setKey(crypto.randomUUID()); load();
    } catch (x: any) { setMsg({ ok: false, t: x.message }); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Nova venda</h1>
      <div className="space-y-3">
        {lines.map((l, i) => (
          <div key={i} className="flex items-end gap-3">
            <div className="flex-1"><label className="label" htmlFor={`pr${i}`}>Produto</label>
              <select id={`pr${i}`} className="field" required value={l.productId} onChange={e => upd(i, { productId: e.target.value })}>
                <option value="">Escolha um produto</option>
                {products.map(p => <option key={p._id} value={p._id}>{p.name} — {brl(p.priceCents)}{p.kind === 'product' ? ` (${p.stock} em estoque)` : ''}</option>)}</select></div>
            <div className="w-24"><label className="label" htmlFor={`q${i}`}>Qtd.</label>
              <input id={`q${i}`} type="number" min={1} className="field" value={l.qty} onChange={e => upd(i, { qty: Math.max(1, parseInt(e.target.value) || 1) })} /></div>
            {lines.length > 1 && <button type="button" className="btn-ghost" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remover</button>}
          </div>))}
        <button type="button" className="btn-ghost" onClick={() => setLines([...lines, { productId: '', qty: 1 }])}>Adicionar item</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="cu">Cliente (opcional)</label><input id="cu" className="field" value={customer} onChange={e => setCustomer(e.target.value)} /></div>
        <div><label className="label" htmlFor="di">Desconto (R$)</label><input id="di" inputMode="decimal" className="field" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
        <div><label className="label" htmlFor="me">Forma de pagamento</label>
          <select id="me" className="field" value={method} onChange={e => setMethod(e.target.value)}><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit">Débito</option><option value="credit">Crédito</option><option value="boleto">Boleto</option></select></div>
        <div><label className="label" htmlFor="in">Parcelas</label><input id="in" type="number" min={1} max={24} className="field" value={inst} onChange={e => setInst(Math.min(24, Math.max(1, parseInt(e.target.value) || 1)))} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={paidNow} onChange={e => setPaidNow(e.target.checked)} />
        Primeira parcela já recebida{inst > 1 && ' (as demais ficam a receber)'}</label>
      <div className="flex items-center justify-between border-t border-line pt-4">
        <div><p className="text-sm text-cost">Total da venda</p><p className="text-2xl font-semibold">{brl(total)}</p></div>
        <button className="btn" disabled={busy || gross === 0}>Registrar venda</button>
      </div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-gain' : 'text-loss'}`}>{msg.t}</p>}
    </form>);
}
