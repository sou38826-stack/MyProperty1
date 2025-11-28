import { Request, Response, NextFunction } from "express";
import path from "path";

export interface AuthUser {
  id: string;
  role?: string;
  isAdmin?: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthUser | null;
}

// Lightweight attachUser: if X-User-Id header or ?userId present, attach a simple user object.
export async function attachUser(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    const headerId = req.headers["x-user-id"] || req.headers["x-userid"] || req.query.userId || req.query.user;
    if (headerId) {
      const id = String(headerId);
      // Attach a minimal user object for dev convenience
      req.user = { id, role: id === 'admin' ? 'admin' : 'user', isAdmin: id === 'admin' } as AuthUser;
    } else {
      req.user = null;
    }
  } catch (err) {
    req.user = null;
  }
  return next();
}

// ensureAuth: require req.user to be present (useful if some routes use file-based attachUser)
export function ensureAuth(req: AuthRequest, res: Response, next: NextFunction) {
  // allow anonymous property postings
  try {
    if (req.method === 'POST' && req.path && req.path.startsWith('/api/properties')) return next();
  } catch (e) {}
  if (!req.user) return res.status(401).json({ error: "Authentication required" });
  return next();
}

// requireUser: alias of ensureAuth
export function requireUser(req: AuthRequest, res: Response, next: NextFunction) {
  // allow anonymous property postings
  try {
    if (req.method === 'POST' && req.path && req.path.startsWith('/api/properties')) return next();
  } catch (e) {}
  return ensureAuth(req, res, next);
}

// requireAdmin: ensure user is admin
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const u = req.user;
  if (!u || !(u.isAdmin || u.role === 'admin')) return res.status(403).json({ error: 'Admin access required' });
  return next();
}

// ensureAdmin: same as requireAdmin
export function ensureAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  return requireAdmin(req, res, next);
}