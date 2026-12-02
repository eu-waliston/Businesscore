import { Schema, model } from 'mongoose';
const o = { timestamps: true };
const ref = (r: string) => ({ type: Schema.Types.ObjectId, ref: r });
const co = { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true };
// Todos os valores monetários em CENTAVOS (inteiros) para evitar erros de ponto flutuante.
export const Company = model('Company', new Schema({ name: String, document: String }, o));
export const User = model('User', new Schema({ companyId: co, name: String,
  email: { type: String, unique: true }, passwordHash: String,
  role: { type: String, enum: ['owner', 'manager', 'staff'], default: 'staff' } }, o));
const productSchema = new Schema({ companyId: co, name: { type: String, required: true }, sku: String,
  category: String, kind: { type: String, enum: ['product', 'service'], default: 'product' },
  costCents: { type: Number, default: 0 }, priceCents: { type: Number, required: true },
  stock: { type: Number, default: 0 }, minStock: { type: Number, default: 0 }, supplierId: ref('Supplier'),
  priceHistory: [{ costCents: Number, priceCents: Number, at: { type: Date, default: Date.now } }] }, o);
productSchema.index({ companyId: 1, sku: 1 }, { unique: true, sparse: true });
export const Product = model('Product', productSchema);
export const InventoryMovement = model('InventoryMovement', new Schema({ companyId: co, productId: ref('Product'),
  type: { type: String, enum: ['in', 'out', 'adjust'] }, qty: Number, reason: String, refId: Schema.Types.ObjectId }, o));
const saleSchema = new Schema({ companyId: co, customerName: String,
  items: [{ productId: ref('Product'), name: String, qty: Number,
    unitPriceCents: Number, unitCostCents: Number }], // snapshot histórico de preço e custo
  discountCents: { type: Number, default: 0 }, totalCents: Number, costCents: Number,
  paymentMethod: String, status: { type: String, enum: ['completed', 'canceled'], default: 'completed' },
  idempotencyKey: String }, o);
saleSchema.index({ companyId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });
export const Sale = model('Sale', saleSchema);
export const Receivable = model('Receivable', new Schema({ companyId: co, saleId: ref('Sale'), number: Number,
  amountCents: Number, dueDate: Date, status: { type: String, enum: ['pending', 'paid', 'canceled'], default: 'pending' },
  paidAt: Date }, o));
export const Expense = model('Expense', new Schema({ companyId: co, description: String, category: String,
  type: { type: String, enum: ['fixed', 'variable'], default: 'variable' }, amountCents: Number, dueDate: Date,
  status: { type: String, enum: ['pending', 'paid'], default: 'pending' }, paidAt: Date }, o));
const person = { companyId: co, name: { type: String, required: true }, phone: String, email: String, document: String };
export const Customer = model('Customer', new Schema(person, o));
export const Supplier = model('Supplier', new Schema(person, o));
export const Purchase = model('Purchase', new Schema({ companyId: co, supplierId: ref('Supplier'),
  items: [{ productId: ref('Product'), name: String, qty: Number, unitCostCents: Number }],
  totalCents: Number, dueDate: Date, paid: Boolean }, o));
export const AuditLog = model('AuditLog', new Schema({ companyId: co, userId: Schema.Types.ObjectId, role: String,
  method: String, path: String, status: Number, body: Schema.Types.Mixed }, o));
