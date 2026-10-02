# Elder'sVeil Music — Mobile Edition

This project is the existing Elder'sVeil Music website code, modified so the **Android app uses on-device storage** instead of Cloudinary.

## What changed

- Existing Elder'sVeil UI and music player are preserved.
- Android/Capacitor configuration added.
- A local IndexedDB music store was added for the standalone app.
- MP3 files, poster images and metadata are stored on the phone.
- Admin upload/edit/delete/replace operations work without a server or cloud account.
- Existing Node/Express + PostgreSQL backend is retained for the later website version.
- Backend file storage was changed from Cloudinary to local `uploads/` storage.
- Cloudinary is no longer required.

## Important storage behavior

The Android app is **local-first**:

`Android APK → IndexedDB on phone → MP3 + posters + metadata`

This is free and does not require internet for the music library.

If the app is uninstalled or its app data is cleared, its local music library is removed. Before a public release, add an export/import backup feature if you want a safety copy.

## First-run admin account

For the standalone APK:

- Email/username: `admin`
- Password: `eldersveil`

Change this authentication system before distributing the APK publicly.

## Build the Android APK

### 1. Install prerequisites

Install:

- Node.js LTS
- Android Studio
- Android SDK
- JDK 21 or the JDK version recommended by your installed Android Studio/Capacitor version

### 2. Install project packages

From this folder:

```bash
npm install
```

### 3. Create the Android project

```bash
npm run mobile:add
```

If an `android/` directory already exists, skip this step.

### 4. Copy the web app into Android

```bash
npm run mobile:sync
```

### 5. Open Android Studio

```bash
npm run mobile:open
```

Then in Android Studio:

1. Wait for Gradle sync.
2. Connect your Android phone and enable USB debugging, or start an emulator.
3. Select the device.
4. Press **Run ▶**.
5. Test uploading an MP3 and poster.
6. Close and reopen the app.
7. Confirm the song is still present.

### Build a release APK

In Android Studio:

`Build → Generate App Bundles or APKs → Generate APKs`

The debug APK is normally produced under:

```text
android/app/build/outputs/apk/debug/
```

## Existing website/backend

The `backend/` and `database/` folders are kept because they will be reused for the next phase: a proper web version.

The standalone Android app does not require PostgreSQL or Node.js at runtime.

## Project structure

```text
elders-veil-music/
├── frontend/                  # Existing UI + mobile web layer
│   ├── admin/
│   ├── assets/
│   ├── css/
│   └── js/
│       └── local-store.js     # On-device music storage
├── backend/                   # Reused later for website/API
├── database/
├── uploads/                   # Local backend storage
├── resources/
│   ├── icon.png
│   └── splash.png
├── capacitor.config.json
├── package.json
└── BUILD-ANDROID.bat
```

## Recommended next phase

After the APK is stable:

1. Improve Android navigation and player UX.
2. Add local export/import backup.
3. Add playlists and favorites.
4. Reconnect the existing backend for the website.
5. Deploy the web version with permanent server/object storage.
