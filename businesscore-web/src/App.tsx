import { useState } from 'react';
import { api, getToken, roleOf, setToken } from './api';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import SalesHistory from './pages/SalesHistory';
import Finance from './pages/Finance';
import Registry from './pages/Registry';
import Reports from './pages/Reports';
import Insights from './pages/Insights';

function Login({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [f, setF] = useState({ companyName: '', name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string }>(`/auth/${mode}`, { method: 'POST', body: mode === 'login' ? { email: f.email, password: f.password } : f });
      setToken(r.token); onDone(); } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-semibold">BusinessCore</h1>
        <p className="text-sm text-cost">{mode === 'login' ? 'Entre para ver o resultado da sua empresa.' : 'Crie a conta da sua empresa.'}</p>
        {mode === 'register' && <>
          <div><label className="label" htmlFor="c">Nome da empresa</label><input id="c" className="field" required value={f.companyName} onChange={set('companyName')} /></div>
          <div><label className="label" htmlFor="n">Seu nome</label><input id="n" className="field" required value={f.name} onChange={set('name')} /></div></>}
        <div><label className="label" htmlFor="e">E-mail</label><input id="e" type="email" className="field" required value={f.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="p">Senha</label><input id="p" type="password" minLength={8} className="field" required value={f.password} onChange={set('password')} />
          {mode === 'register' && <span className="text-xs text-cost">Mínimo de 8 caracteres.</span>}</div>
        {err && <p role="alert" className="text-sm text-loss">{err}</p>}
        <button className="btn w-full" disabled={busy}>{mode === 'login' ? 'Entrar' : 'Criar conta'}</button>
        <button type="button" className="text-sm text-brand underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho conta'}</button>
      </form>
    </main>);
}

const tabs = [['dashboard', 'Resultado'], ['sales', 'Nova venda'], ['products', 'Produtos'], ['history', 'Vendas'], ['finance', 'Financeiro'], ['registry', 'Cadastros'], ['reports', 'Relatórios'], ['insights', 'Alertas e preços']] as const;
export default function App() {
  const [authed, setAuthed] = useState(!!getToken());
  const [tab, setTab] = useState<typeof tabs[number][0]>('dashboard');
  const visible = roleOf() === 'staff' ? tabs.filter(t => ['sales', 'products', 'history'].includes(t[0])) : tabs;
  if (!authed) return <Login onDone={() => { setTab(roleOf() === 'staff' ? 'sales' : 'dashboard'); setAuthed(true); }} />;
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col md:flex-row">
      <nav className="flex gap-1 border-b border-line p-4 md:w-52 md:flex-col md:border-b-0 md:border-r">
        <span className="mb-0 mr-4 text-lg font-semibold md:mb-6">BusinessCore</span>
        {visible.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-current={tab === k}
            className={`rounded px-3 py-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-brand/40 ${tab === k ? 'bg-brand text-white' : 'hover:bg-white'}`}>{l}</button>))}
        <button className="ml-auto rounded px-3 py-2 text-left text-sm text-cost hover:bg-white md:ml-0 md:mt-auto"
          onClick={() => { setToken(null); setAuthed(false); }}>Sair</button>
      </nav>
      <main className="flex-1 p-4 md:p-8">
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'sales' && <Sales />}
        {tab === 'products' && <Products />}
        {tab === 'history' && <SalesHistory />}
        {tab === 'finance' && <Finance />}
        {tab === 'registry' && <Registry />}
        {tab === 'reports' && <Reports />}
        {tab === 'insights' && <Insights />}
      </main>
    </div>);
}
