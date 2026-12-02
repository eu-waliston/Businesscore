import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { Company, User } from '../../shared/models';
import { ah, auth, HttpError, requireAuth, requireRole, secret } from '../../shared/http';
const r = Router();
const token = (u: any) => jwt.sign({ userId: u.id, companyId: String(u.companyId), role: u.role }, secret(), { expiresIn: '8h' });
r.post('/register', ah(async (req, res) => {
  const b = z.object({ companyName: z.string().min(2), name: z.string().min(2), email: z.string().email(), password: z.string().min(8) }).parse(req.body);
  const company = await Company.create({ name: b.companyName });
  const user = await User.create({ companyId: company._id, name: b.name, email: b.email.toLowerCase(),
    passwordHash: await bcrypt.hash(b.password, 10), role: 'owner' });
  res.status(201).json({ token: token(user) });
}));
r.post('/login', ah(async (req, res) => {
  const b = z.object({ email: z.string().email(), password: z.string() }).parse(req.body);
  const u = await User.findOne({ email: b.email.toLowerCase() });
  if (!u || !(await bcrypt.compare(b.password, u.passwordHash!))) throw new HttpError(401, 'Credenciais inválidas');
  res.json({ token: token(u) });
}));
// O dono cadastra a equipe (gerente ou vendedor).
r.post('/users', requireAuth, requireRole('owner'), ah(async (req, res) => {
  const b = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(['manager', 'staff']) }).parse(req.body);
  const u = await User.create({ companyId: auth(req).companyId, name: b.name, email: b.email.toLowerCase(), passwordHash: await bcrypt.hash(b.password, 10), role: b.role });
  res.status(201).json({ id: u.id, name: u.name, email: u.email, role: u.role });
}));
export default r;
