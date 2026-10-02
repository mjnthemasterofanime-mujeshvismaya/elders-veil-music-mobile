const Player = (() => {
    const audio = new Audio();
    audio.preload = "metadata";

    let state = {
        queue: [],
        index: 0,
        time: 0
    };

    try {
        const saved = JSON.parse(localStorage.getItem("ev_state") || "{}");

        if (Array.isArray(saved.queue)) {
            state.queue = saved.queue;
        }

        if (Number.isInteger(saved.index)) {
            state.index = saved.index;
        } else if (Number.isInteger(saved.i)) {
            state.index = saved.i;
        }

        if (Number.isFinite(saved.time)) {
            state.time = saved.time;
        } else if (Number.isFinite(saved.t)) {
            state.time = saved.t;
        }
    } catch (error) {
        console.warn("Unable to restore player state:", error);
    }

    if (!Array.isArray(state.queue)) {
        state.queue = [];
    }

    if (
        state.index < 0 ||
        state.index >= state.queue.length
    ) {
        state.index = 0;
    }

    const savedVolume = Number.parseFloat(
        localStorage.getItem("ev_vol")
    );

    audio.volume = Number.isFinite(savedVolume)
        ? Math.max(0, Math.min(1, savedVolume))
        : 0.8;

    const currentTrack = () => {
        return state.queue[state.index] || null;
    };

    function formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) {
            return "0:00";
        }

        const totalSeconds = Math.floor(seconds);
        const minutes = Math.floor(totalSeconds / 60);
        const remainingSeconds = totalSeconds % 60;

        return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    let lastSave = 0;

    function saveState() {
        try {
            localStorage.setItem(
                "ev_state",
                JSON.stringify({
                    queue: state.queue,
                    index: state.index,
                    time: Number.isFinite(audio.currentTime)
                        ? audio.currentTime
                        : 0
                })
            );
        } catch (error) {
            console.warn("Unable to save player state:", error);
        }
    }

    window.addEventListener("pagehide", saveState);

    function updateUI() {
        const track = currentTrack();

        document
            .querySelectorAll("[data-player], #ctl")
            .forEach(container => {

                const find = role =>
                    container.querySelector(`[data-role="${role}"]`);

                container.classList.toggle("hidden", !track);

                if (track) {
                    const title = find("title");
                    const artist = find("artist");
                    const poster = find("poster");

                    if (title) {
                        title.textContent =
                            track.title || "Untitled";

                        if (title.tagName === "A") {
                            title.href =
                                `/player.html?id=${track.id}`;
                        }
                    }

                    if (artist) {
                        artist.textContent =
                            track.artist || "Elder'sVeil Studio";
                    }

                    if (poster) {
                        poster.onerror = () => {
                            poster.onerror = null;
                            poster.src =
                                "/assets/elder-veil-logo.png";
                            poster.classList.add(
                                "fallback-poster"
                            );
                        };

                        poster.src =
                            track.poster_url ||
                            "/assets/elder-veil-logo.png";

                        poster.alt =
                            `Poster for ${track.title || "music"}`;
                    }
                }

                const playButton = find("play");

                if (playButton) {
                    playButton.innerHTML = audio.paused
                        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
                        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';

                    playButton.setAttribute(
                        "aria-label",
                        audio.paused ? "Play" : "Pause"
                    );

                    playButton.title =
                        audio.paused ? "Play" : "Pause";
                }

                const seek = find("seek");

                if (seek) {
                    const duration = audio.duration;

                    if (
                        Number.isFinite(duration) &&
                        duration > 0
                    ) {
                        seek.value =
                            (audio.currentTime / duration) * 100;
                    } else {
                        seek.value = 0;
                    }
                }

                const current = find("cur");

                if (current) {
                    current.textContent =
                        formatTime(audio.currentTime);
                }

                const duration = find("dur");

                if (duration) {
                    duration.textContent =
                        formatTime(audio.duration);
                }

                const volume = find("vol");

                if (volume) {
                    volume.value =
                        Math.round(audio.volume * 100);
                }

                const mute = find("mute");

                if (mute) {
                    const muted =
                        audio.muted || audio.volume === 0;

                    mute.innerHTML = muted
                        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm13.6 3 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4z"/></svg>'
                        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12.5 3a3.5 3.5 0 0 0-2-3.16v6.31a3.5 3.5 0 0 0 2-3.15zm-2-7.75v2.06a6 6 0 0 1 0 11.38v2.06a8 8 0 0 0 0-15.5z"/></svg>';

                    mute.setAttribute(
                        "aria-label",
                        muted ? "Unmute" : "Mute"
                    );

                    mute.title =
                        muted ? "Unmute" : "Mute";
                }
            });
    }

    function load(index, autoplay = false) {
        const track = state.queue[index];

        if (!track || !track.audio_url) {
            console.warn("Invalid track:", track);
            return;
        }

        state.index = index;
        state.time = 0;

        audio.pause();

        audio.src = track.audio_url;
        audio.load();

        document.dispatchEvent(
            new CustomEvent("trackchange", {
                detail: track
            })
        );

        updateUI();
        saveState();

        if (autoplay) {
            const playPromise = audio.play();

            if (playPromise) {
                playPromise.catch(error => {
                    console.warn(
                        "Unable to autoplay:",
                        error
                    );

                    if (typeof toast === "function") {
                        toast("Unable to play this track.");
                    }
                });
            }
        }
    }

    function setQueue(list, id, autoplay = true) {
        if (!Array.isArray(list)) {
            return;
        }

        const index = list.findIndex(
            track =>
                Number(track.id) === Number(id)
        );

        if (index < 0) {
            console.warn(
                "Track not found in queue:",
                id
            );
            return;
        }

        state.queue = [...list];

        load(index, autoplay);
    }

    function next() {
        if (!state.queue.length) {
            return;
        }

        const nextIndex =
            (state.index + 1) %
            state.queue.length;

        load(nextIndex, true);
    }

    function previous() {
        if (!state.queue.length) {
            return;
        }

        if (audio.currentTime > 3) {
            audio.currentTime = 0;
            updateUI();
            return;
        }

        const previousIndex =
            (state.index - 1 + state.queue.length) %
            state.queue.length;

        load(previousIndex, true);
    }

    function togglePlay() {
        if (!currentTrack()) {
            return;
        }

        if (audio.paused) {
            const promise = audio.play();

            if (promise) {
                promise.catch(error => {
                    console.error(
                        "Play failed:",
                        error
                    );

                    if (typeof toast === "function") {
                        toast(
                            "Unable to play this track."
                        );
                    }
                });
            }
        } else {
            audio.pause();
        }
    }

    function toggleMute() {
        audio.muted = !audio.muted;
        updateUI();
    }

    /* -----------------------------------------
       AUDIO EVENTS
       ----------------------------------------- */

    audio.addEventListener("loadstart", () => {
        updateUI();
    });

    audio.addEventListener("loadedmetadata", () => {
        console.log(
            "Audio metadata loaded:",
            audio.duration
        );

        updateUI();

        document.dispatchEvent(
            new CustomEvent("player:metadata", {
                detail: {
                    duration: audio.duration
                }
            })
        );
    });

    audio.addEventListener("durationchange", () => {
        updateUI();
    });

    audio.addEventListener("canplay", () => {
        updateUI();
    });

    audio.addEventListener("play", () => {
        updateUI();
    });

    audio.addEventListener("playing", () => {
        updateUI();
    });

    audio.addEventListener("pause", () => {
        updateUI();
        saveState();
    });

    audio.addEventListener("timeupdate", () => {
        updateUI();

        document.dispatchEvent(
            new CustomEvent("player:timeupdate", {
                detail: {
                    currentTime: audio.currentTime,
                    duration: audio.duration
                }
            })
        );

        if (Date.now() - lastSave > 2000) {
            lastSave = Date.now();
            saveState();
        }
    });

    audio.addEventListener("progress", () => {
        updateUI();
    });

    audio.addEventListener("seeked", () => {
        updateUI();
        saveState();
    });

    audio.addEventListener("volumechange", () => {
        updateUI();

        try {
            localStorage.setItem(
                "ev_vol",
                String(audio.volume)
            );
        } catch {}
    });

    audio.addEventListener("ended", () => {
        next();
    });

    audio.addEventListener("error", () => {
        console.error(
            "Audio error:",
            audio.error
        );

        updateUI();

        if (
            audio.src &&
            typeof toast === "function"
        ) {
            toast("Unable to load this track.");
        }
    });

    /* -----------------------------------------
       GLOBAL PLAYER CONTROLS
       ----------------------------------------- */

    document.addEventListener("click", event => {
        const button =
            event.target.closest("[data-role]");

        if (!button) {
            return;
        }

        const role =
            button.dataset.role;

        if (role === "play") {
            togglePlay();
        }

        if (role === "next") {
            next();
        }

        if (role === "prev") {
            previous();
        }

        if (role === "mute") {
            toggleMute();
        }
    });

    document.addEventListener("input", event => {
        const target = event.target;

        if (target.dataset.role === "seek") {
            const duration = audio.duration;

            if (
                Number.isFinite(duration) &&
                duration > 0
            ) {
                const percent =
                    Number(target.value) / 100;

                audio.currentTime =
                    percent * duration;
            }

            return;
        }

        if (target.dataset.role === "vol") {
            const value =
                Number(target.value);

            audio.muted = false;

            audio.volume =
                Math.max(
                    0,
                    Math.min(1, value / 100)
                );

            try {
                localStorage.setItem(
                    "ev_vol",
                    String(audio.volume)
                );
            } catch {}

            updateUI();
        }
    });

    window.addEventListener(
        "ev:set-current-time",
        event => {
            const time =
                Number(event.detail?.time);

            if (
                !Number.isFinite(time) ||
                !Number.isFinite(audio.duration)
            ) {
                return;
            }

            audio.currentTime =
                Math.max(
                    0,
                    Math.min(
                        time,
                        audio.duration
                    )
                );

            updateUI();
        }
    );

    document.addEventListener(
        "keydown",
        event => {
            const tag =
                document.activeElement?.tagName || "";

            if (
                event.code === "Space" &&
                !/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(tag) &&
                currentTrack()
            ) {
                event.preventDefault();
                togglePlay();
            }
        }
    );

    /* -----------------------------------------
       PLAYER CONTROLS HTML
       ----------------------------------------- */

    const controls = `
        <div class="pl-main">

            <div class="pl-btns">

                <button
                    class="ic"
                    type="button"
                    data-role="prev"
                    aria-label="Previous"
                    title="Previous"
                >⏮</button>

                <button
                    class="ic big"
                    type="button"
                    data-role="play"
                    aria-label="Play"
                    title="Play"
                ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>

                <button
                    class="ic"
                    type="button"
                    data-role="next"
                    aria-label="Next"
                    title="Next"
                ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14l9-7zm10 0v14h2V5z"/></svg></button>

            </div>

            <div class="pl-seek">

                <span data-role="cur">0:00</span>

                <input
                    type="range"
                    min="0"
                    max="100"
                    step="0.1"
                    value="0"
                    data-role="seek"
                    aria-label="Seek"
                >

                <span data-role="dur">0:00</span>

            </div>

        </div>
    `;

    const volume = `
        <div class="pl-vol">

            <button
                class="ic"
                type="button"
                data-role="mute"
                aria-label="Mute"
                title="Mute"
            ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12.5 3a3.5 3.5 0 0 0-2-3.16v6.31a3.5 3.5 0 0 0 2-3.15zm-2-7.75v2.06a6 6 0 0 1 0 11.38v2.06a8 8 0 0 0 0-15.5z"/></svg></button>

            <input
                type="range"
                min="0"
                max="100"
                step="1"
                value="${Math.round(audio.volume * 100)}"
                data-role="vol"
                aria-label="Volume"
            >

        </div>
    `;

    window.playerControls =
        controls + volume;

    /* -----------------------------------------
       PLAYER BAR
       ----------------------------------------- */

    function init() {
        if (document.body.classList.contains("full")) {
            return;
        }

        document.body.classList.add("has-player");

        document.body.insertAdjacentHTML(
            "beforeend",
            `
            <div
                class="bar hidden"
                data-player
                role="region"
                aria-label="Music player"
            >

                <div class="now">

                    <img
                        data-role="poster"
                        alt=""
                    >

                    <div>

                        <a
                            data-role="title"
                            href="/player.html"
                        ></a>

                        <span
                            data-role="artist"
                        ></span>

                    </div>

                </div>

                ${controls}

                ${volume}

            </div>
            `
        );

        const track = currentTrack();

        if (track && track.audio_url) {
            audio.src = track.audio_url;
            audio.load();

            audio.addEventListener(
                "loadedmetadata",
                () => {
                    if (
                        state.time > 0 &&
                        Number.isFinite(audio.duration)
                    ) {
                        audio.currentTime =
                            Math.min(
                                state.time,
                                audio.duration
                            );
                    }

                    updateUI();
                },
                { once: true }
            );
        }

        updateUI();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            init
        );
    } else {
        init();
    }

    return {
        setQueue,
        load,
        toggle: togglePlay,

        get current() {
            return currentTrack();
        },

        get queue() {
            return state.queue;
        },

        get currentTime() {
            return audio.currentTime;
        },

        get duration() {
            return audio.duration;
        }
    };
})();


/* ============================================================
   FULL PLAYER PAGE
   ============================================================ */

if (document.body.dataset.page === "player") {

    const root = $("#full");
    const background = $("#bg");
    const cover = $("#cover");
    const title = $("#t");
    const meta = $("#meta");
    const about = $("#about");
    const lyricsPanel = $("#lyrics-panel");
    const lyricsBadge = $("#lyrics-badge");
    const controls = $("#ctl");

    if (controls) {
        controls.innerHTML =
            window.playerControls;
    }

    let activeLyrics = [];
    let syncedLyrics = false;

    function parseLRC(text) {
        const result = [];

        String(text || "")
            .replace(/\r\n/g, "\n")
            .split("\n")
            .forEach(line => {

                const matches = [
                    ...line.matchAll(
                        /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g
                    )
                ];

                if (!matches.length) {
                    return;
                }

                const lyric =
                    line
                        .replace(
                            /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g,
                            ""
                        )
                        .trim();

                matches.forEach(match => {

                    result.push({
                        time:
                            Number(match[1]) * 60 +
                            Number(match[2]),

                        text: lyric
                    });

                });
            });

        return result
            .filter(item =>
                Number.isFinite(item.time)
            )
            .sort(
                (a, b) =>
                    a.time - b.time
            );
    }

    function renderLyrics(text) {

        activeLyrics =
            parseLRC(text);

        syncedLyrics =
            activeLyrics.length > 0;

        if (lyricsBadge) {
            lyricsBadge.hidden =
                !syncedLyrics;
        }

        if (!String(text || "").trim()) {

            lyricsPanel.innerHTML = `
                <div class="lyrics-empty">

                    <span class="lyrics-empty-mark">
                        ♪
                    </span>

                    <h3>Lyrics unavailable</h3>

                    <p>
                        Lyrics for this song have not been added yet.
                    </p>

                </div>
            `;

            return;
        }

        if (syncedLyrics) {

            lyricsPanel.innerHTML =
                activeLyrics
                    .map(
                        (item, index) => `
                            <button
                                class="lyric-line"
                                type="button"
                                data-lyric-index="${index}"
                            >
                                ${esc(item.text)}
                            </button>
                        `
                    )
                    .join("");

            return;
        }

        lyricsPanel.innerHTML = `
            <div class="lyrics-plain">
                ${esc(text)}
            </div>
        `;
    }

    function showTrack(track) {

        if (!track) {
            return;
        }

        document.title =
            `${track.title} – Elder'sVeil Music`;

        if (background) {
            background.style.backgroundImage =
                `url("${track.poster_url || ""}")`;
        }

        if (cover) {
            cover.src =
                track.poster_url ||
                "/assets/elder-veil-logo.png";

            cover.alt =
                `Poster for ${track.title}`;
        }

        if (title) {
            title.textContent =
                track.title || "Untitled";
        }

        if (meta) {
            meta.textContent =
                [
                    track.artist,
                    track.album,
                    track.genre
                ]
                    .filter(Boolean)
                    .join(" • ");
        }

        if (about) {
            about.textContent =
                track.description || "";
        }

        renderLyrics(
            track.lyrics || ""
        );
    }

    function updateActiveLyric(time) {

        if (!syncedLyrics) {
            return;
        }

        let activeIndex = -1;

        for (
            let index = 0;
            index < activeLyrics.length;
            index++
        ) {
            if (
                activeLyrics[index].time <= time
            ) {
                activeIndex = index;
            } else {
                break;
            }
        }

        lyricsPanel
            .querySelectorAll(".lyric-line")
            .forEach((element, index) => {

                element.classList.toggle(
                    "active",
                    index === activeIndex
                );

            });

        const activeElement =
            lyricsPanel.querySelector(
                ".lyric-line.active"
            );

        if (
            activeElement &&
            !window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            activeElement.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }
    }

    lyricsPanel?.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    "[data-lyric-index]"
                );

            if (!button) {
                return;
            }

            const lyric =
                activeLyrics[
                    Number(
                        button.dataset.lyricIndex
                    )
                ];

            if (lyric) {
                window.dispatchEvent(
                    new CustomEvent(
                        "ev:set-current-time",
                        {
                            detail: {
                                time: lyric.time
                            }
                        }
                    )
                );
            }
        }
    );

    document.addEventListener(
        "player:timeupdate",
        event => {
            updateActiveLyric(
                event.detail?.currentTime || 0
            );
        }
    );

    /* -----------------------------------------
       LOAD TRACK
       ----------------------------------------- */

    (async () => {

        const id =
            Number.parseInt(
                new URLSearchParams(
                    location.search
                ).get("id"),
                10
            );

        if (!id) {

            root.hidden = false;

            root.innerHTML = `
                <div class="state player-error">
                    Choose a song from the
                    <a href="/music.html">
                        music library
                    </a>.
                </div>
            `;

            return;
        }

        try {

            const [track, library] =
                await Promise.all([
                    api(`/api/music/${id}`),
                    api("/api/music")
                ]);

            const existingQueue =
                Array.isArray(Player.queue)
                    ? Player.queue
                    : [];

            const hasCurrent =
                existingQueue.some(
                    item =>
                        Number(item.id) ===
                        Number(track.id)
                );

            let queue;

            if (
                existingQueue.length > 1 &&
                hasCurrent
            ) {
                queue = existingQueue;
            } else if (
                Array.isArray(library) &&
                library.length
            ) {
                queue = library;
            } else {
                queue = [track];
            }

            if (
                !queue.some(
                    item =>
                        Number(item.id) ===
                        Number(track.id)
                )
            ) {
                queue.push(track);
            }

            Player.setQueue(
                queue,
                track.id,
                false
            );

            showTrack(track);

            root.hidden = false;

        } catch (error) {

            console.error(
                "Unable to load player:",
                error
            );

            root.hidden = false;

            root.innerHTML = `
                <div class="state player-error">
                    ${esc(
                        error?.message ||
                        "Unable to load this song."
                    )}
                </div>
            `;
        }

    })();
}