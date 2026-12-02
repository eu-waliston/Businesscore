import { Router } from 'express';
import { z } from 'zod';
import { InventoryMovement, Product } from '../../shared/models';
import { ah, auth, HttpError } from '../../shared/http';
const r = Router();
const schema = z.object({ name: z.string().min(1), sku: z.string().optional(), category: z.string().optional(),
  kind: z.enum(['product', 'service']).default('product'), costCents: z.number().int().min(0).default(0),
  priceCents: z.number().int().min(0), minStock: z.number().int().min(0).default(0) });
r.get('/', ah(async (req, res) => {
  const items = await Product.find({ companyId: auth(req).companyId }).sort('name').lean();
  res.json(items.map(p => ({ ...p, marginPct: p.priceCents ? +(((p.priceCents - p.costCents) / p.priceCents) * 100).toFixed(2) : 0,
    lowStock: p.kind === 'product' && p.stock <= p.minStock })));
}));
r.post('/', ah(async (req, res) => {
  const b = schema.parse(req.body);
  res.status(201).json(await Product.create({ ...b, companyId: auth(req).companyId, priceHistory: [{ costCents: b.costCents, priceCents: b.priceCents }] }));
}));
r.put('/:id', ah(async (req, res) => {
  const b = schema.partial().parse(req.body);
  const p = await Product.findOne({ _id: req.params.id, companyId: auth(req).companyId });
  if (!p) throw new HttpError(404, 'Produto não encontrado');
  if ((b.priceCents !== undefined && b.priceCents !== p.priceCents) || (b.costCents !== undefined && b.costCents !== p.costCents))
    p.priceHistory.push({ costCents: b.costCents ?? p.costCents, priceCents: b.priceCents ?? p.priceCents, at: new Date() } as any);
  Object.assign(p, b); await p.save(); res.json(p);
}));
// Entrada de mercadoria ou ajuste de inventário (qty pode ser negativo no ajuste).
r.post('/:id/stock', ah(async (req, res) => {
  const b = z.object({ qty: z.number().int().refine(n => n !== 0), type: z.enum(['in', 'adjust']), reason: z.string().optional() }).parse(req.body);
  const { companyId } = auth(req);
  const p = await Product.findOneAndUpdate({ _id: req.params.id, companyId, ...(b.qty < 0 ? { stock: { $gte: -b.qty } } : {}) },
    { $inc: { stock: b.qty } }, { new: true });
  if (!p) throw new HttpError(409, 'Estoque insuficiente ou produto inexistente');
  await InventoryMovement.create({ companyId, productId: p._id, type: b.type, qty: b.qty, reason: b.reason });
  res.json(p);
}));
export default r;
