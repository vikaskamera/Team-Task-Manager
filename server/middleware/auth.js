import jwt from 'jsonwebtoken';
import { get } from '../db.js';

const secret = process.env.JWT_SECRET || 'dev-secret-change-me';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const payload = jwt.verify(token, secret);
    const user = await get('SELECT id, name, email FROM users WHERE id = ?', [payload.id]);

    if (!user) {
      return res.status(401).json({ message: 'Invalid session.' });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session.' });
  }
}

export function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '7d' });
}
