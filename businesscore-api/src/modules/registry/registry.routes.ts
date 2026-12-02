import { Router } from 'express';
import { z } from 'zod';
import { Customer, Supplier } from '../../shared/models';
import { ah, auth, HttpError } from '../../shared/http';
const schema = z.object({ name: z.string().min(1), phone: z.string().optional(), email: z.string().email().optional().or(z.literal('')), document: z.string().optional() });
function crud(M: any) {
  const r = Router();
  r.get('/', ah(async (req, res) => res.json(await M.find({ companyId: auth(req).companyId }).sort('name').lean())));
  r.post('/', ah(async (req, res) => res.status(201).json(await M.create({ ...schema.parse(req.body), companyId: auth(req).companyId }))));
  r.put('/:id', ah(async (req, res) => {
    const x = await M.findOneAndUpdate({ _id: req.params.id, companyId: auth(req).companyId }, schema.partial().parse(req.body), { new: true });
    if (!x) throw new HttpError(404, 'Registro não encontrado'); res.json(x);
  }));
  return r;
}
export const customers = crud(Customer), suppliers = crud(Supplier);
