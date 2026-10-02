const db = require('../config/database');
const storage = require('../services/storageService');
const { checkFile } = require('../middleware/uploadMiddleware');

const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bool = (v) => v === true || v === 'true' || v === 'on';
const dateOrNull = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null);
const lyricsOrNull = (v) => {
  if (typeof v !== 'string') return null;
  const value = v.replace(/\r\n/g, '\n').trim();
  return value ? value.slice(0, 50000) : null;
};
const PUBLIC_COLUMNS = 'id, title, artist, album, genre, description, lyrics, release_date, poster_url, audio_url, featured, created_at, updated_at';
const isUserError = (e) => e.message && /must be|not a valid/.test(e.message);

// ---------- PUBLIC ----------
// GET /api/music?q=&genre=&album=&sort=newest|alpha&featured=true&limit=
exports.list = async (req, res, next) => {
  try {
    const { q = '', genre = '', album = '', sort = 'newest', featured, limit } = req.query;
    const where = [], p = [];
    if (q) { p.push(`%${q}%`); const n = p.length;
      where.push(`(title ILIKE $${n} OR artist ILIKE $${n} OR album ILIKE $${n} OR genre ILIKE $${n})`); }
    if (genre) { p.push(`%${genre}%`); where.push(`genre ILIKE $${p.length}`); }
    if (album) { p.push(album); where.push(`album = $${p.length}`); }
    if (featured === 'true') where.push('featured');
    let sql = `SELECT ${PUBLIC_COLUMNS} FROM music ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${sort === 'alpha' ? 'title ASC' : 'created_at DESC'}`;
    if (limit) { p.push(Math.min(parseInt(limit) || 50, 200)); sql += ` LIMIT $${p.length}`; }
    res.json((await db.query(sql, p)).rows);
  } catch (e) { next(e); }
};

// GET /api/music/meta -> genres + albums for filters and categories
exports.meta = async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT genre, album FROM music');
    const genres = new Set(), albums = new Set();
    rows.forEach(r => {
      (r.genre || '').split(/[\/,]/).map(s => s.trim()).filter(Boolean).forEach(g => genres.add(g));
      if (r.album) albums.add(r.album);
    });
    res.json({ genres: [...genres].sort(), albums: [...albums].sort() });
  } catch (e) { next(e); }
};

exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM music WHERE id = $1`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Music not found.' });
    res.json(rows[0]);
  } catch (e) { next(e); }
};

// ---------- ADMIN ----------
exports.stats = async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS songs, COUNT(DISTINCT album)::int AS albums,
      COUNT(DISTINCT artist)::int AS artists, COUNT(DISTINCT genre)::int AS genres FROM music`);
    res.json(rows[0]);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  const saved = [];
  try {
    const title = clean(req.body.title, 200), artist = clean(req.body.artist, 200);
    const audio = req.files?.audio?.[0], poster = req.files?.poster?.[0];
    if (!title || !artist) return res.status(400).json({ error: 'Title and artist are required.' });
    if (!audio || !poster) return res.status(400).json({ error: 'Both an MP3 file and a poster image are required.' });
    const audioExt = checkFile(audio, 'audio'), posterExt = checkFile(poster, 'poster');
    const audio_url = await storage.save(audio.buffer, 'music', audioExt); saved.push(audio_url);
    const poster_url = await storage.save(poster.buffer, 'posters', posterExt); saved.push(poster_url);
    const { rows } = await db.query(
      `INSERT INTO music (title, artist, album, genre, description, lyrics, release_date, poster_url, audio_url, featured)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [title, artist, clean(req.body.album, 200) || null, clean(req.body.genre, 200) || null,
       clean(req.body.description, 2000) || null, lyricsOrNull(req.body.lyrics),
       dateOrNull(req.body.release_date), poster_url, audio_url, bool(req.body.featured)]);
    res.status(201).json(rows[0]);
  } catch (e) {
    for (const u of saved) await storage.remove(u); // no orphaned files
    if (isUserError(e)) return res.status(400).json({ error: e.message });
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const cur = (await db.query('SELECT * FROM music WHERE id = $1', [req.params.id])).rows[0];
    if (!cur) return res.status(404).json({ error: 'Music not found.' });
    const b = req.body;
    const { rows } = await db.query(
      `UPDATE music SET title=$1, artist=$2, album=$3, genre=$4, description=$5, lyrics=$6, release_date=$7, featured=$8, updated_at=now()
       WHERE id=$9 RETURNING *`,
      [clean(b.title, 200) || cur.title, clean(b.artist, 200) || cur.artist,
       'album' in b ? clean(b.album, 200) || null : cur.album,
       'genre' in b ? clean(b.genre, 200) || null : cur.genre,
       'description' in b ? clean(b.description, 2000) || null : cur.description,
       'lyrics' in b ? lyricsOrNull(b.lyrics) : cur.lyrics,
       'release_date' in b ? dateOrNull(b.release_date) : cur.release_date,
       'featured' in b ? bool(b.featured) : cur.featured, req.params.id]);
    res.json(rows[0]);
  } catch (e) { next(e); }
};

// Shared by replace-audio and replace-poster: store new file, update DB, then delete the old file.
const replaceFile = (field, folder, column) => async (req, res, next) => {
  let newUrl;
  try {
    const cur = (await db.query('SELECT * FROM music WHERE id = $1', [req.params.id])).rows[0];
    if (!cur) return res.status(404).json({ error: 'Music not found.' });
    const file = req.files?.[field]?.[0];
    if (!file) return res.status(400).json({ error: 'Choose a file to upload.' });
    const ext = checkFile(file, field);
    newUrl = await storage.save(file.buffer, folder, ext);
    const { rows } = await db.query(`UPDATE music SET ${column}=$1, updated_at=now() WHERE id=$2 RETURNING *`, [newUrl, req.params.id]);
    await storage.remove(cur[column]);
    res.json(rows[0]);
  } catch (e) {
    if (newUrl) await storage.remove(newUrl);
    if (isUserError(e)) return res.status(400).json({ error: e.message });
    next(e);
  }
};
exports.replaceAudio = replaceFile('audio', 'music', 'audio_url');
exports.replacePoster = replaceFile('poster', 'posters', 'poster_url');

exports.remove = async (req, res, next) => {
  try {
    const { rows } = await db.query('DELETE FROM music WHERE id = $1 RETURNING *', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Music not found.' });
    await storage.remove(rows[0].audio_url);
    await storage.remove(rows[0].poster_url);
    res.json({ ok: true });
  } catch (e) { next(e); }
};
