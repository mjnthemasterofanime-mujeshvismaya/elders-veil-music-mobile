require('dotenv').config({
  path: require('path').resolve(__dirname, '.env')
});
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const db = require('./config/database');
const storage = require('./services/storageService');

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.startsWith('change-this'))
  console.warn('WARNING: set a strong SESSION_SECRET in .env');

const app = express();
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'same-site' },
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ['https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:', 'https:'],
    mediaSrc: ["'self'", 'https:'],
    connectSrc: [
  "'self'",
  "https://elders-veil-music-mobile.onrender.com"
]
  } }
}));
if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/music', require('./routes/music'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Log the real error on the server, send a safe message to the browser.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const port = process.env.PORT || 3000;
db.query('SELECT 1')
  .then(() => db.query('ALTER TABLE music ADD COLUMN IF NOT EXISTS lyrics TEXT'))
  .then(() => {
    console.log('PostgreSQL connected');
    app.listen(port, () => console.log(`Elder’sVeil Music running at http://localhost:${port}`));
  })
  .catch(e => {
    console.error('Cannot connect to PostgreSQL:', e.message);
    process.exit(1);
  });
