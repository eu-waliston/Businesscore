import { useEffect, useState } from 'react';
import { api, brl, toCents } from '../api';

export default function Insights() {
  const [alerts, setAlerts] = useState<{ level: string; text: string }[] | null>(null); const [err, setErr] = useState('');
  const [f, setF] = useState({ cost: '', tax: '6', fee: '3', opex: '5', margin: '20' }); const [r, setR] = useState<any>(null);
  useEffect(() => { api('/reports/alerts').then(setAlerts).catch(e => setErr(e.message)); }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const pct = (s: string) => parseFloat(s.replace(',', '.')) || 0;
  async function calc(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { setR(await api('/reports/price', { method: 'POST', body: { costCents: toCents(f.cost), taxPct: pct(f.tax), feePct: pct(f.fee), opexPct: pct(f.opex), marginPct: pct(f.margin) } })); } catch (x: any) { setErr(x.message); setR(null); }
  }
  return (
    <div className="max-w-2xl space-y-10">
      <section><h1 className="mb-3 text-2xl font-semibold">Alertas</h1>
        {!alerts ? <p className="text-cost">Verificando…</p> : alerts.length === 0 ? <p className="text-sm text-gain">Nada exige atenção agora.</p> :
          <ul className="space-y-2 text-sm">{alerts.map((a, i) => <li key={i} className="border-l-4 border-loss bg-white px-3 py-2">{a.text}</li>)}</ul>}
      </section>
      <section><h2 className="mb-1 text-lg font-semibold">Simulador de preço</h2>
        <p className="mb-3 text-sm text-cost">Informe o custo e os percentuais que incidem sobre o preço de venda. O sistema calcula o preço que garante a margem desejada.</p>
        <form onSubmit={calc} className="grid gap-3 sm:grid-cols-5">
          {([['cost', 'Custo (R$)'], ['tax', 'Impostos (%)'], ['fee', 'Taxa de pagamento (%)'], ['opex', 'Custos operacionais (%)'], ['margin', 'Margem desejada (%)']] as const).map(([k, l]) =>
            <div key={k}><label className="label" htmlFor={k}>{l}</label><input id={k} inputMode="decimal" required className="field" value={f[k]} onChange={set(k)} /></div>)}
          <div className="sm:col-span-5"><button className="btn">Calcular preço</button></div>
        </form>
        {err && <p role="alert" className="mt-3 text-sm text-loss">{err}</p>}
        {r && <div className="mt-4"><p className="text-sm text-cost">Preço de venda recomendado</p><p className="text-3xl font-semibold">{brl(r.priceCents)}</p>
          <p className="mt-1 text-sm text-cost">Impostos {brl(r.taxCents)} · taxa {brl(r.feeCents)} · operacional {brl(r.opexCents)} · <strong className="text-gain">lucro {brl(r.profitCents)}</strong></p></div>}
      </section>
    </div>);
}
