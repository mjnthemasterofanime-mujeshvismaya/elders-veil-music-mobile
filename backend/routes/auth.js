const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const requireAdmin = require('../middleware/authMiddleware');

// Max 10 login attempts per 15 minutes per IP.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many attempts. Try again in 15 minutes.' } });

router.post('/login', loginLimiter, c.login);
router.post('/logout', c.logout);
router.get('/me', requireAdmin, c.me);
module.exports = router;
