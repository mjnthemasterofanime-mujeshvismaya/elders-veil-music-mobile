const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '../../uploads');
const FOLDERS = new Set(['music', 'posters']);

for (const folder of FOLDERS) fs.mkdirSync(path.join(ROOT, folder), { recursive: true });

function safeExt(ext, fallback = '.bin') {
  const e = String(ext || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  return e.startsWith('.') ? e : (e ? `.${e}` : fallback);
}

async function save(buffer, folder, ext) {
  if (!FOLDERS.has(folder)) throw new Error('Invalid storage folder.');
  const filename = `${Date.now()}-${crypto.randomUUID()}${safeExt(ext)}`;
  const absolute = path.join(ROOT, folder, filename);
  await fs.promises.writeFile(absolute, buffer);
  return `/uploads/${folder}/${filename}`;
}

async function remove(url) {
  try {
    if (!url) return;
    const marker = '/uploads/';
    const idx = String(url).indexOf(marker);
    if (idx < 0) return;
    const relative = String(url).slice(idx + marker.length);
    const absolute = path.resolve(ROOT, relative);
    if (!absolute.startsWith(ROOT + path.sep)) return;
    await fs.promises.unlink(absolute);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Local storage delete error:', error.message);
  }
}

module.exports = { ROOT, save, remove };
