CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS music (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  artist VARCHAR(200) NOT NULL,
  album VARCHAR(200),
  genre VARCHAR(200),
  description TEXT,
  lyrics TEXT,
  release_date DATE,
  poster_url TEXT NOT NULL,
  audio_url TEXT NOT NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE music ADD COLUMN IF NOT EXISTS lyrics TEXT;

CREATE INDEX IF NOT EXISTS idx_music_created ON music (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_music_title ON music (lower(title));
CREATE INDEX IF NOT EXISTS idx_music_genre ON music (genre);
CREATE INDEX IF NOT EXISTS idx_music_album ON music (album);
CREATE INDEX IF NOT EXISTS idx_music_featured ON music (featured) WHERE featured;
