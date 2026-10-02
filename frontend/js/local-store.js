/*
 * Elder'sVeil Music — Local Mobile Storage
 * ---------------------------------------------------------
 * Standalone Android mode: music, posters and metadata live
 * inside the app's local IndexedDB database. No Cloudinary,
 * PostgreSQL or internet is required for the music library.
 */
(() => {
  const DB_NAME = 'elders-veil-music-local';
  const DB_VERSION = 1;
  const SONGS = 'songs';
  const AUTH = 'auth';
  const LOCAL = true;
  const MAX_AUDIO = 30 * 1024 * 1024;
  const MAX_POSTER = 5 * 1024 * 1024;

  window.EV_LOCAL_MODE = !!window.Capacitor?.isNativePlatform?.();

  const openDB = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SONGS)) db.createObjectStore(SONGS, { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains(AUTH)) db.createObjectStore(AUTH, { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Local storage could not be opened.'));
  });

  const tx = async (store, mode, fn) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let result;
      try { result = fn(s); } catch (e) { reject(e); return; }
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('Local storage error.'));
      t.onabort = () => reject(t.error || new Error('Local storage transaction aborted.'));
    });
  };

  const req = (r) => new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

  const allSongs = () => tx(SONGS, 'readonly', s => req(s.getAll()));
  const getSong = id => tx(SONGS, 'readonly', s => req(s.get(Number(id))));
  const putSong = song => tx(SONGS, 'readwrite', s => req(s.put(song)));
  const deleteSong = id => tx(SONGS, 'readwrite', s => req(s.delete(Number(id))));
  const getAuth = () => tx(AUTH, 'readonly', s => req(s.get('credentials')));
  const putAuth = value => tx(AUTH, 'readwrite', s => req(s.put({ key: 'credentials', ...value })));

  const sha256 = async value => {
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const defaultAdminHash = 'd8c0f7f55d8c4c4d6f20f3b6b4f6f7e6f3c8e6e2a4b9d4a1f8f3b8f1a1e6e0f0';
  // The first-run password is initialized below with a real SHA-256 value.
  async function ensureAuth() {
    let a = await getAuth();
    if (!a) {
      a = { email: 'admin', passwordHash: await sha256('eldersveil'), initializedAt: Date.now() };
      await putAuth(a);
    }
    return a;
  }

  const blobUrl = blob => blob ? URL.createObjectURL(blob) : '';
  const expose = song => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album || null,
    genre: song.genre || null,
    description: song.description || null,
    lyrics: song.lyrics || null,
    release_date: song.release_date || null,
    featured: !!song.featured,
    created_at: song.created_at,
    updated_at: song.updated_at,
    audio_url: blobUrl(song.audio_blob),
    poster_url: blobUrl(song.poster_blob)
  });

  const normalize = value => String(value ?? '').trim();
  const bool = value => value === true || value === 'true' || value === 'on' || value === '1';
  const validAudio = f => f && ((f.type === 'audio/mpeg') || /\.mp3$/i.test(f.name));
  const validPoster = f => f && (/^image\/(jpeg|png|webp)$/i.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name));

  function parseQuery(url) {
    const q = String(url).split('?')[1] || '';
    return new URLSearchParams(q);
  }

  async function listSongs(url) {
    let list = await allSongs();
    const p = parseQuery(url);
    const q = normalize(p.get('q')).toLowerCase();
    const genre = normalize(p.get('genre')).toLowerCase();
    const album = normalize(p.get('album')).toLowerCase();
    const featured = p.get('featured') === 'true';
    if (q) list = list.filter(x => [x.title, x.artist, x.album, x.genre].some(v => normalize(v).toLowerCase().includes(q)));
    if (genre) list = list.filter(x => normalize(x.genre).toLowerCase() === genre);
    if (album) list = list.filter(x => normalize(x.album).toLowerCase() === album);
    if (featured) list = list.filter(x => !!x.featured);
    const sort = p.get('sort') || 'newest';
    if (sort === 'title') list.sort((a,b) => a.title.localeCompare(b.title));
    else if (sort === 'artist') list.sort((a,b) => a.artist.localeCompare(b.artist));
    else list.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    const limit = Number(p.get('limit'));
    if (Number.isFinite(limit) && limit > 0) list = list.slice(0, limit);
    return list.map(expose);
  }

  async function handle(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const path = String(url).split('?')[0];

    if (path === '/api/auth/me' && method === 'GET') {
      const logged = localStorage.getItem('ev_local_admin') === '1';
      if (!logged) throw Object.assign(new Error('Not authenticated.'), { status: 401 });
      return { authenticated: true, user: { email: 'admin' } };
    }

    if (path === '/api/auth/login' && method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      const a = await ensureAuth();
      const ok = body.email === a.email && await sha256(body.password || '') === a.passwordHash;
      if (!ok) throw Object.assign(new Error('Invalid admin credentials.'), { status: 401 });
      localStorage.setItem('ev_local_admin', '1');
      return { ok: true };
    }

    if (path === '/api/auth/logout' && method === 'POST') {
      localStorage.removeItem('ev_local_admin');
      return { ok: true };
    }

    const protectedWrite = method !== 'GET';
    if (protectedWrite && localStorage.getItem('ev_local_admin') !== '1') {
      throw Object.assign(new Error('Admin login required.'), { status: 401 });
    }

    if (path === '/api/music' && method === 'GET') return listSongs(url);

    if (path === '/api/music/meta' && method === 'GET') {
      const list = await allSongs();
      return {
        albums: [...new Set(list.map(x => x.album).filter(Boolean))].sort(),
        genres: [...new Set(list.map(x => x.genre).filter(Boolean))].sort()
      };
    }

    if (path === '/api/music/stats' && method === 'GET') {
      const list = await allSongs();
      return {
        songs: list.length,
        albums: new Set(list.map(x => x.album).filter(Boolean)).size,
        artists: new Set(list.map(x => x.artist).filter(Boolean)).size,
        genres: new Set(list.map(x => x.genre).filter(Boolean)).size
      };
    }

    const match = path.match(/^\/api\/music\/(\d+)$/);
    if (match && method === 'PUT') {
      const id = Number(match[1]);
      const song = await getSong(id);
      if (!song) throw Object.assign(new Error('Music not found.'), { status: 404 });
      const body = JSON.parse(options.body || '{}');
      Object.assign(song, {
        title: normalize(body.title) || song.title,
        artist: normalize(body.artist) || song.artist,
        album: 'album' in body ? normalize(body.album) || null : song.album,
        genre: 'genre' in body ? normalize(body.genre) || null : song.genre,
        description: 'description' in body ? normalize(body.description) || null : song.description,
        lyrics: 'lyrics' in body ? String(body.lyrics || '').trim() || null : song.lyrics,
        release_date: 'release_date' in body ? body.release_date || null : song.release_date,
        featured: 'featured' in body ? bool(body.featured) : song.featured,
        updated_at: new Date().toISOString()
      });
      await putSong(song);
      return expose(song);
    }

    if (match && method === 'DELETE') {
      const song = await getSong(Number(match[1]));
      if (!song) throw Object.assign(new Error('Music not found.'), { status: 404 });
      await deleteSong(song.id);
      return { ok: true };
    }

    const replace = path.match(/^\/api\/music\/(\d+)\/replace-(audio|poster)$/);
    if (replace && method === 'POST') {
      const song = await getSong(Number(replace[1]));
      if (!song) throw Object.assign(new Error('Music not found.'), { status: 404 });
      const fd = options.body;
      const field = replace[2];
      const file = fd.get(field);
      if (!file) throw Object.assign(new Error('Choose a file to upload.'), { status: 400 });
      if (field === 'audio') {
        if (!validAudio(file) || file.size > MAX_AUDIO) throw Object.assign(new Error('Choose an MP3 file up to 30 MB.'), { status: 400 });
        song.audio_blob = file;
      } else {
        if (!validPoster(file) || file.size > MAX_POSTER) throw Object.assign(new Error('Choose a JPG, PNG or WebP poster up to 5 MB.'), { status: 400 });
        song.poster_blob = file;
      }
      song.updated_at = new Date().toISOString();
      await putSong(song);
      return expose(song);
    }

    if (path === '/api/music' && method === 'POST') {
      const fd = options.body;
      const audio = fd.get('audio'), poster = fd.get('poster');
      if (!normalize(fd.get('title')) || !normalize(fd.get('artist'))) throw Object.assign(new Error('Title and artist are required.'), { status: 400 });
      if (!validAudio(audio)) throw Object.assign(new Error('Choose an MP3 file.'), { status: 400 });
      if (audio.size > MAX_AUDIO) throw Object.assign(new Error('MP3 must be 30 MB or smaller.'), { status: 400 });
      if (!validPoster(poster)) throw Object.assign(new Error('Choose a JPG, PNG or WebP poster.'), { status: 400 });
      if (poster.size > MAX_POSTER) throw Object.assign(new Error('Poster must be 5 MB or smaller.'), { status: 400 });
      const now = new Date().toISOString();
      const song = {
        title: normalize(fd.get('title')),
        artist: normalize(fd.get('artist')),
        album: normalize(fd.get('album')) || null,
        genre: normalize(fd.get('genre')) || null,
        description: normalize(fd.get('description')) || null,
        lyrics: String(fd.get('lyrics') || '').trim() || null,
        release_date: fd.get('release_date') || null,
        featured: bool(fd.get('featured')),
        audio_blob: audio,
        poster_blob: poster,
        created_at: now,
        updated_at: now
      };
      const id = await putSong(song);
      song.id = id;
      return expose(song);
    }

    throw Object.assign(new Error('Not found.'), { status: 404 });
  }

  window.EVLocalStore = {
    handle,
    reset: async () => {
      const db = await openDB();
      db.close();
      await new Promise((resolve,reject) => {
        const r = indexedDB.deleteDatabase(DB_NAME);
        r.onsuccess = resolve; r.onerror = () => reject(r.error);
      });
      localStorage.removeItem('ev_local_admin');
      location.reload();
    }
  };
})();
