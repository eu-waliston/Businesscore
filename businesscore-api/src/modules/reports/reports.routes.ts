import { Router } from 'express';
import { Types } from 'mongoose';
import { suggestPrice } from '../../shared/pricing';
import { HttpError } from '../../shared/http';
import { Expense, Product, Receivable, Sale } from '../../shared/models';
import { ah, auth } from '../../shared/http';
const r = Router();
const range = (q: any) => { const to = q.to ? new Date(q.to) : new Date(); const from = q.from ? new Date(q.from) : new Date(to.getFullYear(), to.getMonth(), 1); return { from, to }; };
const sum = { $group: { _id: null, v: { $sum: '$amountCents' } } };
// Dashboard: faturamento (competência) separado do caixa (efetivamente recebido/pago).
r.get('/dashboard', ah(async (req, res) => {
  const companyId = new Types.ObjectId(auth(req).companyId); const { from, to } = range(req.query);
  const [s] = await Sale.aggregate([{ $match: { companyId, status: 'completed', createdAt: { $gte: from, $lte: to } } },
    { $group: { _id: null, revenue: { $sum: '$totalCents' }, cogs: { $sum: '$costCents' }, count: { $sum: 1 } } }]);
  const [exp] = await Expense.aggregate([{ $match: { companyId, category: { $ne: 'compras de mercadoria' }, dueDate: { $gte: from, $lte: to } } }, sum]);
  const [rcv] = await Receivable.aggregate([{ $match: { companyId, status: 'paid' } }, sum]);
  const [pay] = await Expense.aggregate([{ $match: { companyId, status: 'paid' } }, sum]);
  const [pRec] = await Receivable.aggregate([{ $match: { companyId, status: 'pending' } }, sum]);
  const [pExp] = await Expense.aggregate([{ $match: { companyId, status: 'pending' } }, sum]);
  const revenue = s?.revenue ?? 0, gross = revenue - (s?.cogs ?? 0), expenses = exp?.v ?? 0;
  res.json({ period: { from, to }, revenueCents: revenue, grossProfitCents: gross, expensesCents: expenses,
    netResultCents: gross - expenses, marginPct: revenue ? +(((gross - expenses) / revenue) * 100).toFixed(2) : 0,
    salesCount: s?.count ?? 0, cashBalanceCents: (rcv?.v ?? 0) - (pay?.v ?? 0),
    receivablePendingCents: pRec?.v ?? 0, payablePendingCents: pExp?.v ?? 0 });
}));
r.get('/profitability/products', ah(async (req, res) => {
  const companyId = new Types.ObjectId(auth(req).companyId); const { from, to } = range(req.query);
  res.json(await Sale.aggregate([{ $match: { companyId, status: 'completed', createdAt: { $gte: from, $lte: to } } }, { $unwind: '$items' },
    { $group: { _id: '$items.productId', name: { $first: '$items.name' }, qty: { $sum: '$items.qty' },
      revenue: { $sum: { $multiply: ['$items.qty', '$items.unitPriceCents'] } }, cost: { $sum: { $multiply: ['$items.qty', '$items.unitCostCents'] } } } },
    { $addFields: { profit: { $subtract: ['$revenue', '$cost'] } } },
    { $addFields: { marginPct: { $cond: [{ $gt: ['$revenue', 0] }, { $multiply: [{ $divide: ['$profit', '$revenue'] }, 100] }, 0] } } },
    { $sort: { profit: -1 } }]));
}));
// Fluxo de caixa: extrato do que foi efetivamente pago/recebido + previsão mensal do que está pendente.
r.get('/cashflow', ah(async (req, res) => {
  const cid = auth(req).companyId, companyId = new Types.ObjectId(cid);
  const [rp, ep, rpend, epend, [rin], [rout]] = await Promise.all([
    Receivable.find({ companyId: cid, status: 'paid' }).populate('saleId', 'customerName').sort('-paidAt').limit(100).lean(),
    Expense.find({ companyId: cid, status: 'paid' }).sort('-paidAt').limit(100).lean(),
    Receivable.find({ companyId: cid, status: 'pending' }).lean(), Expense.find({ companyId: cid, status: 'pending' }).lean(),
    Receivable.aggregate([{ $match: { companyId, status: 'paid' } }, sum]), Expense.aggregate([{ $match: { companyId, status: 'paid' } }, sum])]);
  const movements = [
    ...rp.map((x: any) => ({ date: x.paidAt, type: 'in', description: `Venda${x.saleId?.customerName ? ' · ' + x.saleId.customerName : ''} (parcela ${x.number})`, amountCents: x.amountCents })),
    ...ep.map((x: any) => ({ date: x.paidAt, type: 'out', description: x.description, amountCents: x.amountCents }))]
    .sort((a, b) => +new Date(b.date!) - +new Date(a.date!));
  const m: Record<string, { inCents: number; outCents: number }> = {}; const key = (d: Date) => new Date(d).toISOString().slice(0, 7);
  rpend.forEach(x => { const k = key(x.dueDate!); (m[k] ||= { inCents: 0, outCents: 0 }).inCents += x.amountCents!; });
  epend.forEach(x => { const k = key(x.dueDate!); (m[k] ||= { inCents: 0, outCents: 0 }).outCents += x.amountCents!; });
  let bal = (rin?.v ?? 0) - (rout?.v ?? 0); const balanceCents = bal;
  // Projeção: claramente separada do realizado (seção 8.4).
  const forecast = Object.keys(m).sort().map(k => { bal += m[k].inCents - m[k].outCents; return { month: k, ...m[k], projectedBalanceCents: bal }; });
  res.json({ balanceCents, movements, forecast });
}));
// DRE: receita bruta − descontos = líquida − CMV = lucro bruto − despesas = resultado.
r.get('/dre', ah(async (req, res) => {
  const companyId = new Types.ObjectId(auth(req).companyId); const { from, to } = range(req.query);
  const [s] = await Sale.aggregate([{ $match: { companyId, status: 'completed', createdAt: { $gte: from, $lte: to } } },
    { $group: { _id: null, net: { $sum: '$totalCents' }, disc: { $sum: '$discountCents' }, cogs: { $sum: '$costCents' } } }]);
  const cats = await Expense.aggregate([{ $match: { companyId, category: { $ne: 'compras de mercadoria' }, dueDate: { $gte: from, $lte: to } } },
    { $group: { _id: '$category', v: { $sum: '$amountCents' } } }, { $sort: { v: -1 } }]);
  const net = s?.net ?? 0, disc = s?.disc ?? 0, cogs = s?.cogs ?? 0, exp = cats.reduce((a, c) => a + c.v, 0);
  res.json({ period: { from, to }, grossRevenueCents: net + disc, discountsCents: disc, netRevenueCents: net, cogsCents: cogs,
    grossProfitCents: net - cogs, expensesByCategory: cats.map(c => ({ category: c._id, amountCents: c.v })), expensesCents: exp, netResultCents: net - cogs - exp });
}));
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
r.get('/alerts', ah(async (req, res) => {
  const cid = auth(req).companyId, companyId = new Types.ObjectId(cid); const now = new Date();
  const d30 = new Date(+now - 30 * 864e5), d60 = new Date(+now - 60 * 864e5);
  const rev = (m: object) => Sale.aggregate([{ $match: { companyId, status: 'completed', ...m } }, { $group: { _id: null, v: { $sum: '$totalCents' } } }]);
  const [prods, [oRec], [oExp], [cur], [prev]] = await Promise.all([Product.find({ companyId: cid }).lean(),
    Receivable.aggregate([{ $match: { companyId, status: 'pending', dueDate: { $lt: now } } }, sum]),
    Expense.aggregate([{ $match: { companyId, status: 'pending', dueDate: { $lt: now } } }, sum]),
    rev({ createdAt: { $gte: d30 } }), rev({ createdAt: { $gte: d60, $lt: d30 } })]);
  const out: { level: 'warn' | 'info'; text: string }[] = [];
  const low = prods.filter(p => p.kind === 'product' && p.stock <= p.minStock);
  if (low.length) out.push({ level: 'warn', text: `Estoque baixo: ${low.map(p => p.name).join(', ')}.` });
  const neg = prods.filter(p => p.costCents > p.priceCents);
  if (neg.length) out.push({ level: 'warn', text: `Vendendo abaixo do custo: ${neg.map(p => p.name).join(', ')}.` });
  if (oRec) out.push({ level: 'warn', text: `${brl(oRec.v)} em contas a receber já venceram.` });
  if (oExp) out.push({ level: 'warn', text: `${brl(oExp.v)} em contas a pagar já venceram.` });
  if (prev?.v > 0 && (cur?.v ?? 0) < prev.v * 0.8) out.push({ level: 'warn', text: `Faturamento dos últimos 30 dias caiu ${Math.round((1 - (cur?.v ?? 0) / prev.v) * 100)}% frente aos 30 anteriores.` });
  res.json(out);
}));
r.post('/price', ah(async (req, res) => {
  const n = (k: string) => Number(req.body?.[k]) || 0;
  try { res.json(suggestPrice({ costCents: Math.round(n('costCents')), taxPct: n('taxPct'), feePct: n('feePct'), opexPct: n('opexPct'), marginPct: n('marginPct') })); }
  catch (e: any) { throw new HttpError(400, e.message); }
}));
export default r;
