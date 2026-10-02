const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const cookieOpts = () => ({
  httpOnly: true,                                   // JavaScript cannot read the cookie
  sameSite: 'strict',                               // blocks cross-site requests (CSRF)
  secure: process.env.NODE_ENV === 'production',    // HTTPS only in production
  maxAge: 8 * 60 * 60 * 1000
});

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return res.status(400).json({ error: 'Enter your email and password.' });
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    // Same message for unknown email and wrong password.
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Incorrect email or password.' });
    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, process.env.SESSION_SECRET, { expiresIn: '8h' });
    res.cookie('token', token, cookieOpts());
    res.json({ name: user.name });
  } catch (e) { next(e); }
};

exports.logout = (req, res) => { res.clearCookie('token'); res.json({ ok: true }); };
exports.me = (req, res) => res.json({ id: req.user.id, name: req.user.name, role: req.user.role });
