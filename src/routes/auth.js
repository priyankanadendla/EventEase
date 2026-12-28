const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { SECRET, auth } = require('../middleware');

router.post('/register', (req, res) => {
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

router.post('/login', (req, res) => {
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
router.post('/change-password', auth, (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!currentPassword || newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    return res.status(400).json({ error: 'Current password is required and new password must be 8–72 UTF-8 bytes.' });
  }
  const account = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
  if (!account || !bcrypt.compareSync(currentPassword, account.password)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  if (bcrypt.compareSync(newPassword, account.password)) {
    return res.status(400).json({ error: 'New password must be different from the current password.' });
  }
  const hash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, req.user.id);
  return res.json({ message: 'Password changed successfully. Please sign in again on other devices.' });
});

module.exports = router;
