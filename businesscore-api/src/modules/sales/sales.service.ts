import mongoose from 'mongoose';
import { splitInstallments } from '../../shared/money';
import { InventoryMovement, Product, Receivable, Sale } from '../../shared/models';
import { HttpError } from '../../shared/http';
export interface SaleInput { customerName?: string; items: { productId: string; qty: number }[]; discountCents: number;
  paymentMethod: string; installments: number; paidNow: boolean; idempotencyKey?: string }

// Fluxo integrado (seção 6): venda → baixa de estoque → movimentação → recebíveis → custo congelado.
// Tudo em uma transação (requer MongoDB em replica set).
export async function createSale(companyId: string, input: SaleInput) {
  if (input.idempotencyKey) {
    const dup = await Sale.findOne({ companyId, idempotencyKey: input.idempotencyKey });
    if (dup) return dup; // proteção contra operações duplicadas
  }
  const session = await mongoose.startSession();
  try {
    let sale: any;
    await session.withTransaction(async () => {
      const items: any[] = []; let gross = 0, cost = 0;
      for (const it of input.items) {
        const p = await Product.findOne({ _id: it.productId, companyId }).session(session);
        if (!p) throw new HttpError(404, 'Produto não encontrado');
        if (p.kind === 'product') {
          const upd = await Product.updateOne({ _id: p._id, companyId, stock: { $gte: it.qty } }, { $inc: { stock: -it.qty } }, { session });
          if (!upd.modifiedCount) throw new HttpError(409, `Estoque insuficiente: ${p.name}`);
        }
        items.push({ productId: p._id, name: p.name, qty: it.qty, unitPriceCents: p.priceCents, unitCostCents: p.costCents, track: p.kind === 'product' });
        gross += p.priceCents * it.qty; cost += p.costCents * it.qty;
      }
      const total = gross - input.discountCents;
      if (total < 0) throw new HttpError(400, 'Desconto maior que o total');
      [sale] = await Sale.create([{ companyId, customerName: input.customerName, items, discountCents: input.discountCents,
        totalCents: total, costCents: cost, paymentMethod: input.paymentMethod, idempotencyKey: input.idempotencyKey }], { session });
      await InventoryMovement.insertMany(items.filter(i => i.track).map(i => ({ companyId, productId: i.productId, type: 'out', qty: -i.qty, reason: 'Venda', refId: sale._id })), { session });
      // Parcelas: o resto da divisão vai na última, somando exatamente o total.
      const n = input.installments, parts = splitInstallments(total, n);
      await Receivable.insertMany(Array.from({ length: n }, (_, i) => {
        const due = new Date(); due.setMonth(due.getMonth() + (input.paidNow ? i : i + 1));
        const paid = input.paidNow && i === 0;
        return { companyId, saleId: sale._id, number: i + 1, amountCents: parts[i],
          dueDate: due, status: paid ? 'paid' : 'pending', paidAt: paid ? new Date() : undefined };
      }), { session });
    });
    return sale;
  } finally { await session.endSession(); }
}

export async function cancelSale(companyId: string, id: string) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const sale = await Sale.findOne({ _id: id, companyId }).session(session);
      if (!sale) throw new HttpError(404, 'Venda não encontrada');
      if (sale.status === 'canceled') throw new HttpError(409, 'Venda já cancelada');
      sale.status = 'canceled'; await sale.save({ session });
      for (const i of sale.items) {
        const p = await Product.findOneAndUpdate({ _id: i.productId, companyId, kind: 'product' }, { $inc: { stock: i.qty! } }, { session });
        if (p) await InventoryMovement.create([{ companyId, productId: p._id, type: 'in', qty: i.qty, reason: 'Estorno de venda', refId: sale._id }], { session });
      }
      await Receivable.updateMany({ saleId: sale._id, status: 'pending' }, { status: 'canceled' }, { session });
    });
  } finally { await session.endSession(); }
}
