// Creates (or updates) the admin user from ADMIN_* values in .env
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../backend/config/database');
(async () => {
  const { ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env'); process.exit(1);
  }
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'admin')
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
    [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]);
  console.log('Admin ready:', ADMIN_EMAIL); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
