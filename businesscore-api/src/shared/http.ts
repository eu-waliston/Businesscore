import { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
export const ah = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res).catch(next); };
export const secret = () => process.env.JWT_SECRET || 'dev-secret';
export interface Auth { userId: string; companyId: string; role: string }
// Toda rota protegida usa req.auth.companyId: isolamento multiempresa.
export const requireAuth: RequestHandler = (req, _res, next) => {
  try { (req as any).auth = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), secret()); next(); }
  catch { next(new HttpError(401, 'Não autenticado')); }
};
export const requireRole = (...roles: string[]): RequestHandler => (req, _res, next) =>
  roles.includes((req as any).auth.role) ? next() : next(new HttpError(403, 'Sem permissão'));
export const auth = (req: Request) => (req as any).auth as Auth;
export const errorHandler = (e: any, _req: Request, res: Response, _n: NextFunction) => {
  if (e?.name === 'ZodError') return res.status(400).json({ error: 'Dados inválidos', details: e.issues });
  if (e?.code === 11000) return res.status(409).json({ error: 'Registro duplicado' });
  res.status(e instanceof HttpError ? e.status : 500).json({ error: e.message || 'Erro interno' });
};
