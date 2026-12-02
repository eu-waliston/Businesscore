import { useEffect, useState } from 'react';
import { api, brl, roleOf, toCents } from '../api';

function People({ kind }: { kind: 'customers' | 'suppliers' }) {
  const [rows, setRows] = useState<any[]>([]); const [f, setF] = useState({ name: '', phone: '', email: '' }); const [err, setErr] = useState('');
  const load = () => api('/' + kind).then(setRows).catch(e => setErr(e.message));
  useEffect(() => { setRows([]); load(); }, [kind]);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/' + kind, { method: 'POST', body: { name: f.name, phone: f.phone || undefined, email: f.email || undefined } }); setF({ name: '', phone: '', email: '' }); load(); } catch (x: any) { setErr(x.message); }
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-6">
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-4">
        <div><label className="label" htmlFor="rn">Nome</label><input id="rn" className="field" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="rp">Telefone</label><input id="rp" className="field" value={f.phone} onChange={set('phone')} /></div>
        <div><label className="label" htmlFor="re">E-mail</label><input id="re" type="email" className="field" value={f.email} onChange={set('email')} /></div>
        <div className="flex items-end"><button className="btn">Adicionar</button></div>
      </form>
      {err && <p role="alert" className="text-sm text-loss">{err}</p>}
      {rows.length === 0 ? <p className="text-sm text-cost">Nenhum registro ainda.</p> :
        <ul className="divide-y divide-line text-sm">{rows.map(r => <li key={r._id} className="flex gap-4 py-2"><span className="flex-1 font-medium">{r.name}</span><span className="text-cost">{r.phone}</span><span className="text-cost">{r.email}</span></li>)}</ul>}
    </div>);
}

function Purchases() {
  const [sup, setSup] = useState<any[]>([]); const [prods, setProds] = useState<any[]>([]); const [list, setList] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState(''); const [due, setDue] = useState(''); const [paid, setPaid] = useState(false);
  const [lines, setLines] = useState([{ productId: '', qty: 1, cost: '' }]); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const load = () => Promise.all([api('/suppliers'), api('/products'), api('/purchases')]).then(([a, b, c]) => { setSup(a); setProds(b.filter((p: any) => p.kind === 'product')); setList(c); });
  useEffect(() => { load(); }, []);
  const upd = (i: number, v: object) => setLines(lines.map((l, j) => (j === i ? { ...l, ...v } : l)));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    try { await api('/purchases', { method: 'POST', body: { supplierId, dueDate: due, paid, items: lines.map(l => ({ productId: l.productId, qty: l.qty, unitCostCents: toCents(l.cost) })) } });
      setMsg({ ok: true, t: 'Compra registrada. Estoque e custo médio atualizados; a conta a pagar foi criada.' }); setLines([{ productId: '', qty: 1, cost: '' }]); load(); } catch (x: any) { setMsg({ ok: false, t: x.message }); }
  }
  if (sup.length === 0) return <p className="text-sm text-cost">Cadastre um fornecedor primeiro para registrar compras.</p>;
  return (
    <div className="space-y-8">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label" htmlFor="ps">Fornecedor</label><select id="ps" className="field" required value={supplierId} onChange={e => setSupplierId(e.target.value)}><option value="">Escolha</option>{sup.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
          <div><label className="label" htmlFor="pd">Vencimento</label><input id="pd" type="date" className="field" required value={due} onChange={e => setDue(e.target.value)} /></div>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} />Já paga</label>
        </div>
        {lines.map((l, i) => <div key={i} className="grid gap-3 sm:grid-cols-[1fr_6rem_8rem_auto]">
          <div><label className="label" htmlFor={`lp${i}`}>Produto</label><select id={`lp${i}`} className="field" required value={l.productId} onChange={e => upd(i, { productId: e.target.value })}><option value="">Escolha</option>{prods.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}</select></div>
          <div><label className="label" htmlFor={`lq${i}`}>Qtd.</label><input id={`lq${i}`} type="number" min={1} className="field" value={l.qty} onChange={e => upd(i, { qty: Math.max(1, parseInt(e.target.value) || 1) })} /></div>
          <div><label className="label" htmlFor={`lc${i}`}>Custo unit. (R$)</label><input id={`lc${i}`} inputMode="decimal" required className="field" value={l.cost} onChange={e => upd(i, { cost: e.target.value })} /></div>
          {lines.length > 1 && <button type="button" className="btn-ghost self-end" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remover</button>}</div>)}
        <div className="flex gap-2"><button type="button" className="btn-ghost" onClick={() => setLines([...lines, { productId: '', qty: 1, cost: '' }])}>Adicionar item</button><button className="btn">Registrar compra</button></div>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-gain' : 'text-loss'}`}>{msg.t}</p>}
      </form>
      {list.length > 0 && <ul className="divide-y divide-line text-sm">{list.map(p => <li key={p._id} className="flex gap-4 py-2"><span className="w-24 text-cost">{new Date(p.createdAt).toLocaleDateString('pt-BR')}</span>
        <span className="flex-1">{p.supplierId?.name} · {p.items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')}</span><strong>{brl(p.totalCents)}</strong></li>)}</ul>}
    </div>);
}

function Team() {
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'staff' }); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function add(e: React.FormEvent) { e.preventDefault(); try { await api('/auth/users', { method: 'POST', body: f }); setMsg({ ok: true, t: `${f.name} agora pode entrar no sistema.` }); setF({ name: '', email: '', password: '', role: 'staff' }); } catch (x: any) { setMsg({ ok: false, t: x.message }); } }
  return (
    <form onSubmit={add} className="grid max-w-xl gap-3 sm:grid-cols-2">
      <p className="text-sm text-cost sm:col-span-2">Vendedor registra vendas e consulta produtos. Gerente também cuida de cadastros, finanças e relatórios.</p>
      <div><label className="label" htmlFor="tn">Nome</label><input id="tn" className="field" required value={f.name} onChange={set('name')} /></div>
      <div><label className="label" htmlFor="te">E-mail</label><input id="te" type="email" className="field" required value={f.email} onChange={set('email')} /></div>
      <div><label className="label" htmlFor="tp">Senha inicial</label><input id="tp" type="password" minLength={8} className="field" required value={f.password} onChange={set('password')} /></div>
      <div><label className="label" htmlFor="tr">Perfil</label><select id="tr" className="field" value={f.role} onChange={set('role')}><option value="staff">Vendedor</option><option value="manager">Gerente</option></select></div>
      <div className="sm:col-span-2"><button className="btn">Criar acesso</button></div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm sm:col-span-2 ${msg.ok ? 'text-gain' : 'text-loss'}`}>{msg.t}</p>}
    </form>);
}

const segs = [['customers', 'Clientes'], ['suppliers', 'Fornecedores'], ['purchases', 'Compras'], ['team', 'Equipe']] as const;
export default function Registry() {
  const [seg, setSeg] = useState<typeof segs[number][0]>('customers');
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Cadastros e compras</h1>
      <div className="flex gap-2">{segs.filter(s => s[0] !== 'team' || roleOf() === 'owner').map(([k, l]) =>
        <button key={k} aria-pressed={seg === k} onClick={() => setSeg(k)} className={`rounded border px-3 py-1.5 text-sm ${seg === k ? 'border-brand bg-brand text-white' : 'border-line hover:bg-white'}`}>{l}</button>)}</div>
      {seg === 'purchases' ? <Purchases /> : seg === 'team' ? <Team /> : <People kind={seg} />}
    </div>);
}
