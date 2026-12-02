import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Expense, InventoryMovement, Product, Purchase, Supplier } from '../../shared/models';
import { ah, auth, HttpError } from '../../shared/http';
const r = Router();
r.get('/', ah(async (req, res) => res.json(await Purchase.find({ companyId: auth(req).companyId }).populate('supplierId', 'name').sort('-createdAt').limit(100).lean())));
// Compra: entrada de estoque + custo médio ponderado + conta a pagar, em uma transação.
r.post('/', ah(async (req, res) => {
  const b = z.object({ supplierId: z.string(), dueDate: z.coerce.date(), paid: z.boolean().default(false),
    items: z.array(z.object({ productId: z.string(), qty: z.number().int().positive(), unitCostCents: z.number().int().min(0) })).min(1) }).parse(req.body);
  const { companyId } = auth(req); const session = await mongoose.startSession(); let purchase: any;
  try {
    await session.withTransaction(async () => {
      const sup = await Supplier.findOne({ _id: b.supplierId, companyId }).session(session);
      if (!sup) throw new HttpError(404, 'Fornecedor não encontrado');
      const items: any[] = []; let total = 0;
      for (const it of b.items) {
        const p = await Product.findOne({ _id: it.productId, companyId, kind: 'product' }).session(session);
        if (!p) throw new HttpError(404, 'Produto não encontrado');
        const avg = Math.round((p.stock * p.costCents + it.qty * it.unitCostCents) / (p.stock + it.qty));
        await Product.updateOne({ _id: p._id }, { $inc: { stock: it.qty }, $set: { costCents: avg, supplierId: sup._id },
          $push: { priceHistory: { costCents: avg, priceCents: p.priceCents, at: new Date() } } }, { session });
        items.push({ productId: p._id, name: p.name, qty: it.qty, unitCostCents: it.unitCostCents }); total += it.qty * it.unitCostCents;
      }
      [purchase] = await Purchase.create([{ companyId, supplierId: sup._id, items, totalCents: total, dueDate: b.dueDate, paid: b.paid }], { session });
      await InventoryMovement.insertMany(items.map(i => ({ companyId, productId: i.productId, type: 'in', qty: i.qty, reason: 'Compra', refId: purchase._id })), { session });
      // Categoria própria: não entra nas despesas do DRE (o custo vai pelo CMV na venda).
      await Expense.create([{ companyId, description: `Compra · ${sup.name}`, category: 'compras de mercadoria', type: 'variable',
        amountCents: total, dueDate: b.dueDate, status: b.paid ? 'paid' : 'pending', paidAt: b.paid ? new Date() : undefined }], { session });
    });
    res.status(201).json(purchase);
  } finally { await session.endSession(); }
}));
export default r;
