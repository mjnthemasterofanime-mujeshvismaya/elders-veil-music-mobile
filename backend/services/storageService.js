const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const BUCKET = process.env.SUPABASE_MUSIC_BUCKET || 'music';

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_SECRET_KEY in backend/.env'
  );
}

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SECRET_KEY
);

function safeExt(ext, fallback = 'bin') {
  const e = String(ext || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '');

  return e.startsWith('.') ? e : `.${e}`;
}

async function save(buffer, folder, ext) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('Invalid file buffer.');
  }

  const filename = `${Date.now()}-${crypto.randomUUID()}${safeExt(ext)}`;
  const objectPath = `${folder}/${filename}`;

  const contentType =
    folder === 'music'
      ? 'audio/mpeg'
      : 'image/jpeg';

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, buffer, {
      contentType,
      upsert: false
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(objectPath);

  return data.publicUrl;
}

async function remove(url) {
  if (!url) return;

  try {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const index = String(url).indexOf(marker);

    if (index === -1) return;

    const objectPath = String(url).slice(index + marker.length);

    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([objectPath]);

    if (error) {
      console.error('Supabase storage delete error:', error.message);
    }
  } catch (error) {
    console.error('Supabase storage delete error:', error.message);
  }
}

module.exports = {
  save,
  remove
};