const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { SECRET, auth } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');
const { validateRegistrationInput } = require('../utils/registrationValidation');
const { validateProfileUpdate } = require('../utils/profileValidation');
const { createLogger } = require('../utils/logger');
const logger = createLogger();

const registrationLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });

router.post('/register', registrationLimiter, (req, res) => {
  const validation = validateRegistrationInput(req.body || {});
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error, field: validation.field });
  }
  const { name, email, password } = validation.value;

  try {
    const result = db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)')
      .run(name, email, bcrypt.hashSync(password, 10));
    const user = { id: result.lastInsertRowid, name, email, role: 'user' };
    return res.status(201).json({ user, token: jwt.sign(user, SECRET, { expiresIn: '7d' }) });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    logger.error('Account registration failed', { message: error.message });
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

router.patch('/me', auth, (req, res) => {
  const validation = validateProfileUpdate(req.body || {});
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error, field: validation.field });
  }
  const updates = validation.value;
  try {
    const fields = Object.keys(updates);
    const assignments = fields.map(field => field + ' = ?').join(', ');
    db.prepare('UPDATE users SET ' + assignments + ' WHERE id = ?')
      .run(...fields.map(field => updates[field]), req.user.id);
    const account = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.user.id);
    return res.json({ user: account });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
});
module.exports = router;
