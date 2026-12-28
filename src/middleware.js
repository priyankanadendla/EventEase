const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const configuredSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === 'production' && !configuredSecret) throw new Error('JWT_SECRET must be configured when NODE_ENV=production.');
const SECRET = configuredSecret || crypto.randomBytes(32).toString('hex');
function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) throw new Error('Missing bearer token');
    req.user = jwt.verify(header.slice(7), SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Please sign in again.' });
  }
}
function admin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  return next();
}
module.exports = { auth, admin, SECRET };
