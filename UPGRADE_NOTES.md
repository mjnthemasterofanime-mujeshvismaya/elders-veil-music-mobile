# Elder'sVeil Music — Upgrade Notes

This version is rebuilt from the uploaded project and keeps the existing PostgreSQL/API architecture and local uploads.

## Main fixes

- Rebuilt the public CSS to remove the broken/missing `.btn` styles.
- Fixed the malformed responsive CSS section that was causing layout rules to collapse.
- Restored clean `Featured Music` and `Recently Added` sections.
- Removed the home-page Genres section.
- Fixed the `Cannot set properties of null (setting 'innerHTML')` failure with guarded DOM rendering.
- Rebuilt music cards with consistent poster, title, artist, album and gold Play controls.
- Added responsive desktop/tablet/mobile layouts.
- Rebuilt the hero carousel with:
  - full artwork visible using `object-fit: contain`
  - blurred poster fill behind the artwork instead of ugly black side-bars
  - working previous/next controls
  - 3-second autoplay
  - dots
  - hover pause and visibility handling
- Rebuilt the bottom music player controls.
- Added a full song page at `/player.html?id=SONG_ID`.
- Added lyrics storage to PostgreSQL.
- Added lyrics input to Add Music and Edit Music.
- Added Apple-Music-inspired lyrics presentation:
  - normal lyrics work as plain text
  - LRC timestamps create synchronized lyrics
  - active line highlights while the song plays
  - clicking a synced lyric seeks to that line
- Existing songs are preserved. Their lyrics are empty until you add them.

## Lyrics format

Plain lyrics:

    Verse one...
    Verse two...
    Chorus...

Synchronized lyrics:

    [00:12.50]First line
    [00:17.20]Second line
    [00:22.80]Third line

You can paste exact lyrics into the admin editor.

## Database

The server automatically runs:

    ALTER TABLE music ADD COLUMN IF NOT EXISTS lyrics TEXT

on startup.

The same migration is also present in `database/schema.sql`.

## Important

The generated package intentionally does NOT include:

- `node_modules/`
- `.env`

Keep your existing `.env` file and run `npm install` in the project folder.

Your existing `uploads/` directory is preserved.

## Start

    npm install
    npm start

Then open:

    http://localhost:3000

## Admin

Use your existing admin credentials.

Admin pages:

- `/admin/dashboard.html`
- `/admin/add-music.html`
- `/admin/manage-music.html`

## Next step for your lyrics

You can give me the exact lyrics for each song. If you also know the timestamp where each line should appear, give them in LRC form and the player will synchronize them. If you only have the lyrics, paste the normal lyrics and they will still display beautifully on the song page.
