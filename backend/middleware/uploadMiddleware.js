const multer = require('multer');
const path = require('path');

const MAX_AUDIO = 30 * 1024 * 1024; // 30 MB
const MAX_POSTER = 5 * 1024 * 1024; // 5 MB

// Files are held in memory, validated, then handed to storageService.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_AUDIO, files: 2 } })
  .fields([{ name: 'audio', maxCount: 1 }, { name: 'poster', maxCount: 1 }]);

function handleUpload(req, res, next) {
  upload(req, res, (err) => {
    if (err) return res.status(400).json({ error: 'Upload failed. Please check the file and try again.' });
    next();
  });
}

// Checks extension + MIME type + real file signature ("magic bytes") + size.
// Returns the extension to store, or throws an Error with a friendly message.
function checkFile(file, kind) {
  const ext = path.extname(file.originalname).toLowerCase();
  const b = file.buffer;
  if (kind === 'audio') {
    if (ext !== '.mp3' || file.mimetype !== 'audio/mpeg') throw new Error('Audio must be an MP3 file.');
    const isId3 = b.slice(0, 3).toString() === 'ID3';
    const isFrame = b[0] === 0xff && (b[1] & 0xe0) === 0xe0;
    if (!isId3 && !isFrame) throw new Error('The audio file is not a valid MP3.');
    return '.mp3';
  }
  if (file.size > MAX_POSTER) throw new Error('Poster must be 5 MB or smaller.');
  const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
  if (!types[ext] || file.mimetype !== types[ext]) throw new Error('Poster must be a JPG, PNG or WebP image.');
  const isJpg = b[0] === 0xff && b[1] === 0xd8;
  const isPng = b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isWebp = b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP';
  if (!(isJpg || isPng || isWebp)) throw new Error('The poster is not a valid image.');
  return ext === '.jpeg' ? '.jpg' : ext;
}

module.exports = { handleUpload, checkFile };
