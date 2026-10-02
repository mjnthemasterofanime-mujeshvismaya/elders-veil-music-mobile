const jwt = require('jsonwebtoken');

// Blocks the request unless a valid admin cookie is present.
module.exports = function requireAdmin(req, res, next) {
  try {
    const user = jwt.verify(req.cookies.token, process.env.SESSION_SECRET);
    if (user.role !== 'admin') throw new Error('not admin');
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Please log in as administrator.' });
  }
};
