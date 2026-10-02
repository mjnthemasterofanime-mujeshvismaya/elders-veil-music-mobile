const router = require('express').Router();
const c = require('../controllers/musicController');
const requireAdmin = require('../middleware/authMiddleware');
const { handleUpload } = require('../middleware/uploadMiddleware');

// Public (fixed paths must come before "/:id")
router.get('/', c.list);
router.get('/search', c.list);           // /api/music/search?q=eternal
router.get('/meta', c.meta);
router.get('/stats', requireAdmin, c.stats);
router.get('/:id(\\d+)', c.getOne);

// Admin only
router.post('/', requireAdmin, handleUpload, c.create);
router.put('/:id(\\d+)', requireAdmin, c.update);
router.delete('/:id(\\d+)', requireAdmin, c.remove);
router.post('/:id(\\d+)/replace-audio', requireAdmin, handleUpload, c.replaceAudio);
router.post('/:id(\\d+)/replace-poster', requireAdmin, handleUpload, c.replacePoster);
module.exports = router;
