import { Router } from 'express';
import { z } from 'zod';
import { Receivable, Sale } from '../../shared/models';
import { ah, auth, HttpError, requireRole } from '../../shared/http';
import { cancelSale, createSale } from './sales.service';
const r = Router();
r.get('/', ah(async (req, res) => res.json(await Sale.find({ companyId: auth(req).companyId }).sort('-createdAt').limit(200).lean())));
r.post('/', ah(async (req, res) => {
  const b = z.object({ customerName: z.string().optional(),
    items: z.array(z.object({ productId: z.string(), qty: z.number().int().positive() })).min(1),
    discountCents: z.number().int().min(0).default(0), paymentMethod: z.string().default('pix'),
    installments: z.number().int().min(1).max(24).default(1), paidNow: z.boolean().default(true),
    idempotencyKey: z.string().optional() }).parse(req.body);
  res.status(201).json(await createSale(auth(req).companyId, b));
}));
r.get('/receivables', requireRole('owner', 'manager'), ah(async (req, res) => res.json(
  await Receivable.find({ companyId: auth(req).companyId }).populate('saleId', 'customerName').sort('dueDate').limit(300).lean())));
r.post('/:id/cancel', requireRole('owner', 'manager'), ah(async (req, res) => { await cancelSale(auth(req).companyId, req.params.id); res.status(204).end(); }));
r.post('/receivables/:id/pay', requireRole('owner', 'manager'), ah(async (req, res) => {
  const x = await Receivable.findOneAndUpdate({ _id: req.params.id, companyId: auth(req).companyId, status: 'pending' }, { status: 'paid', paidAt: new Date() }, { new: true });
  if (!x) throw new HttpError(404, 'Recebível pendente não encontrado'); res.json(x);
}));
export default r;
