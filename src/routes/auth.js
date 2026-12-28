const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { SECRET, auth } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

const registrationLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });

router.post('/register', registrationLimiter, (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const validEmail = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
  }
  if (email.length > 254 || !validEmail) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Password must be 8 or more characters and no more than 72 UTF-8 bytes.' });
  }

  try {
    const result = db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)')
      .run(name, email, bcrypt.hashSync(password, 10));
    const user = { id: result.lastInsertRowid, name, email, role: 'user' };
    return res.status(201).json({ user, token: jwt.sign(user, SECRET, { expiresIn: '7d' }) });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    return res.status(500).json({ error: 'Unable to create account.' });
  }
});

router.post('/login', loginLimiter, (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const account = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!account || !bcrypt.compareSync(password, account.password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = { id: account.id, name: account.name, email: account.email, role: account.role };
  return res.json({ user, token: jwt.sign(user, SECRET, { expiresIn: '7d' }) });
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));
module.exports = router;
