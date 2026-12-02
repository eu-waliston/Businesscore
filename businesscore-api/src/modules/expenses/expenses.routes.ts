import { Router } from 'express';
import { z } from 'zod';
import { Expense } from '../../shared/models';
import { ah, auth, HttpError } from '../../shared/http';
const r = Router();
r.get('/', ah(async (req, res) => res.json(await Expense.find({ companyId: auth(req).companyId }).sort('-dueDate').lean())));
r.post('/', ah(async (req, res) => {
  const b = z.object({ description: z.string().min(1), category: z.string().default('operacional'),
    type: z.enum(['fixed', 'variable']).default('variable'), amountCents: z.number().int().positive(),
    dueDate: z.coerce.date(), installments: z.number().int().min(1).max(60).default(1) }).parse(req.body);
  const { companyId } = auth(req); const n = b.installments, base = Math.floor(b.amountCents / n);
  const docs = Array.from({ length: n }, (_, i) => { const d = new Date(b.dueDate); d.setMonth(d.getMonth() + i);
    return { companyId, description: n > 1 ? `${b.description} (${i + 1}/${n})` : b.description, category: b.category,
      type: b.type, amountCents: i === n - 1 ? b.amountCents - base * (n - 1) : base, dueDate: d }; });
  res.status(201).json(await Expense.insertMany(docs));
}));
r.post('/:id/pay', ah(async (req, res) => {
  const x = await Expense.findOneAndUpdate({ _id: req.params.id, companyId: auth(req).companyId, status: 'pending' }, { status: 'paid', paidAt: new Date() }, { new: true });
  if (!x) throw new HttpError(404, 'Despesa pendente não encontrada'); res.json(x);
}));
export default r;
