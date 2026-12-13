/* =====================================
          JIVA MUSIC PLAYER
======================================*/

// ================= DOM =================

const player = document.getElementById("mainPlayer");
const playBtn = document.getElementById("playBtn");

const songTitle = document.getElementById("songTitle");
const artistName = document.getElementById("artistName");
const coverImg = document.getElementById("coverImg");

const progressBar = document.getElementById("progressBar");
const currentTime = document.getElementById("currentTime");
const duration = document.getElementById("duration");

const youtubeResults = document.getElementById("youtubeResults");


// ================= VARIABLES =================

let songs = [];
let queue = [];

let currentIndex = 0;

let ytPlayer = null;
let ytProgressTimer = null;
let timer = null;

let isShuffle = false;
let isRepeat = false;

let recentlyPlayed = [];
let favorites = [];
let playlists = [];

let activePlaylistId = null;


// ================= BUILD SONG LIST =================

document.querySelectorAll(".play-overlay").forEach(btn => {

    if (btn.dataset.url) {

        songs.push({
            url: btn.dataset.url,
            name: btn.dataset.name
        });

    }

});


// =====================================
//              STORAGE
// =====================================

function readStorage(key, fallback = []) {

    try {

        const value = JSON.parse(
            localStorage.getItem(key) || "null"
        );

        return Array.isArray(value) ? value : fallback;

    } catch (error) {

        return fallback;

    }

}


// =====================================
//          RECENTLY PLAYED
// =====================================

function saveRecentlyPlayed(song) {

    recentlyPlayed = recentlyPlayed.filter(item => {

        if (item.type !== song.type) return true;

        if (item.type === "local") {
            return item.url !== song.url;
        }

        return item.videoId !== song.videoId;

    });

    recentlyPlayed.unshift(song);

    recentlyPlayed = recentlyPlayed.slice(0, 8);

    localStorage.setItem(
        "jivaRecentlyPlayed",
        JSON.stringify(recentlyPlayed)
    );

    renderRecentlyPlayed();

}


function loadRecentlyPlayed() {

    recentlyPlayed = readStorage("jivaRecentlyPlayed");

    renderRecentlyPlayed();

}


function renderRecentlyPlayed() {

    const container = document.getElementById("recentlyPlayed");

    if (!container) return;

    container.innerHTML = "";

    if (recentlyPlayed.length === 0) {

        container.innerHTML = `
            <p class="empty-recent">
                Your recently played songs will appear here.
            </p>
        `;

        return;

    }

    recentlyPlayed.forEach((song, index) => {

        const card = document.createElement("div");

        card.className = "recent-card";

        const image = document.createElement("img");

        image.src = song.type === "youtube"
            ? `https://i.ytimg.com/vi/${encodeURIComponent(song.videoId)}/hqdefault.jpg`
            : `https://picsum.photos/100?random=${index + 20}`;

        image.alt = song.name;

        const info = document.createElement("div");

        info.className = "recent-info";

        const title = document.createElement("h3");

        title.textContent = song.name;

        const artist = document.createElement("p");

        artist.textContent = song.artist || "JIVA Music";

        const button = document.createElement("button");

        button.textContent = "▶";
        button.className = "recent-play";

        button.addEventListener("click", () => {
            playMusicItem(song);
        });

        info.appendChild(title);
        info.appendChild(artist);

        card.appendChild(image);
        card.appendChild(info);
        card.appendChild(button);

        container.appendChild(card);

    });

}


// =====================================
//              FAVORITES
// =====================================

function isFavorite(song) {

    return favorites.some(item => {

        if (item.type !== song.type) return false;

        if (song.type === "local") {
            return item.url === song.url;
        }

        return item.videoId === song.videoId;

    });

}


function toggleFavorite(url, name, type = "local", videoId = null) {

    const song = {
        type,
        url,
        name,
        videoId,
        artist: type === "youtube" ? "YouTube" : "JIVA Music"
    };

    if (isFavorite(song)) {

        favorites = favorites.filter(item => {

            if (item.type !== song.type) return true;

            if (song.type === "local") {
                return item.url !== song.url;
            }

            return item.videoId !== song.videoId;

        });

        showToast("💔 Removed from Favorites");

    } else {

        favorites.unshift(song);

        showToast("❤️ Added to Favorites");

    }

    saveFavorites();

    renderFavorites();

    updateFavoriteButtons();

}


function saveFavorites() {

    localStorage.setItem(
        "jivaFavorites",
        JSON.stringify(favorites)
    );

}


function loadFavorites() {

    favorites = readStorage("jivaFavorites");

    renderFavorites();

    updateFavoriteButtons();

}


function updateFavoriteButtons() {

    document.querySelectorAll(".favorite-btn").forEach(btn => {

        const type = btn.dataset.type || "local";

        const song = {
            type,
            url: btn.dataset.url,
            videoId: btn.dataset.videoId
        };

        const active = isFavorite(song);

        btn.innerHTML = active ? "❤️" : "♡";

        btn.classList.toggle("active", active);

        btn.title = active
            ? "Remove from Favorites"
            : "Add to Favorites";

    });

}


function renderFavorites() {

    const container = document.getElementById("favoritesList");

    if (!container) return;

    container.innerHTML = "";

    if (favorites.length === 0) {

        container.innerHTML = `
            <p class="empty-favorites">
                No favorites yet. Add songs you love! ❤️
            </p>
        `;

        return;

    }

    favorites.forEach((song, index) => {

        const card = document.createElement("div");

        card.className = "song-card favorite-card";

        const cover = document.createElement("div");

        cover.className = "cover";

        const image = document.createElement("img");

        image.src = song.type === "youtube"
            ? `https://i.ytimg.com/vi/${encodeURIComponent(song.videoId)}/hqdefault.jpg`
            : `https://picsum.photos/300?random=${index + 50}`;

        image.alt = song.name;

        const playButton = document.createElement("button");

        playButton.className = "play-overlay";
        playButton.textContent = "▶";

        playButton.addEventListener("click", () => {
            playMusicItem(song);
        });

        cover.appendChild(image);
        cover.appendChild(playButton);

        const info = document.createElement("div");

        info.className = "song-info";

        const title = document.createElement("h3");

        title.className = "song-name";
        title.textContent = song.name;

        const artist = document.createElement("p");

        artist.textContent = song.artist || "JIVA Music";

        const actions = document.createElement("div");

        actions.className = "song-actions";

        const removeButton = document.createElement("button");

        removeButton.className = "favorite-btn active";
        removeButton.textContent = "❤️";

        removeButton.addEventListener("click", () => {

            toggleFavorite(
                song.url,
                song.name,
                song.type,
                song.videoId
            );

        });

        const playlistButton = document.createElement("button");

        playlistButton.className = "playlist-add-btn";
        playlistButton.textContent = "🎼 Playlist";

        playlistButton.addEventListener("click", () => {

            addSongToPlaylist(
                song.url,
                song.name,
                song.type,
                song.videoId,
                song.artist
            );

        });

        actions.appendChild(removeButton);
        actions.appendChild(playlistButton);

        info.appendChild(title);
        info.appendChild(artist);
        info.appendChild(actions);

        card.appendChild(cover);
        card.appendChild(info);

        container.appendChild(card);

    });

}


// =====================================
//              PLAYLISTS
// =====================================

// CREATE PLAYLIST

function createPlaylist() {

    const input = document.getElementById("playlistName");

    const name = input.value.trim();

    if (!name) {

        showToast("⚠️ Enter a playlist name");

        input.focus();

        return;

    }

    const exists = playlists.some(
        playlist => playlist.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {

        showToast("⚠️ Playlist already exists");

        return;

    }

    const playlist = {

        id: Date.now().toString(),

        name: name,

        songs: []

    };

    playlists.push(playlist);

    savePlaylists();

    renderPlaylists();

    input.value = "";

    showToast("🎼 Playlist Created!");

}


// SAVE PLAYLISTS

function savePlaylists() {

    localStorage.setItem(
        "jivaPlaylists",
        JSON.stringify(playlists)
    );

}


// LOAD PLAYLISTS

function loadPlaylists() {

    playlists = readStorage("jivaPlaylists");

    renderPlaylists();

}


// ADD SONG TO PLAYLIST

function addSongToPlaylist(url, name, type = "local", videoId = null, artist = "JIVA Music") {

    if (playlists.length === 0) {

        showToast("⚠️ Create a playlist first");

        document.getElementById("playlistName")?.focus();

        return;

    }

    const options = playlists.map((playlist, index) => {

        return `${index + 1}. ${playlist.name}`;

    }).join("\n");

    const choice = prompt(
        "Choose a playlist by entering its number:\n\n" + options
    );

    if (choice === null) return;

    const index = Number(choice) - 1;

    if (!Number.isInteger(index) || !playlists[index]) {

        showToast("⚠️ Invalid playlist selection");

        return;

    }

    const playlist = playlists[index];

    const song = {

        type,
        url,
        name,
        videoId,
        artist: artist || "JIVA Music"

    };

    const alreadyExists = playlist.songs.some(item => {

        if (item.type !== song.type) return false;

        if (item.type === "local") {
            return item.url === song.url;
        }

        return item.videoId === song.videoId;

    });

    if (alreadyExists) {

        showToast("⚠️ Song already in this playlist");

        return;

    }

    playlist.songs.push(song);

    savePlaylists();

    renderPlaylists();

    showToast("🎵 Added to " + playlist.name);

}


// RENDER PLAYLISTS

function renderPlaylists() {

    const container = document.getElementById("playlistsList");

    if (!container) return;

    container.innerHTML = "";

    if (playlists.length === 0) {

        container.innerHTML = `
            <p class="empty-playlists">
                No playlists yet. Create your first playlist! 🎵
            </p>
        `;

        return;

    }

    playlists.forEach(playlist => {

        const card = document.createElement("div");

        card.className = "song-card playlist-card";

        const cover = document.createElement("div");

        cover.className = "cover playlist-cover";

        const image = document.createElement("img");

        image.src = "https://picsum.photos/300?random=" + playlist.id;

        image.alt = playlist.name;

        cover.appendChild(image);

        const info = document.createElement("div");

        info.className = "song-info";

        const title = document.createElement("h3");

        title.className = "song-name";

        title.textContent = "🎼 " + playlist.name;

        const count = document.createElement("p");

        count.textContent = playlist.songs.length + " songs";

        const actions = document.createElement("div");

        actions.className = "song-actions";

        // PLAY ALL

        const playButton = document.createElement("button");

        playButton.className = "queue-btn";

        playButton.textContent = "▶ Play All";

        playButton.addEventListener("click", () => {

            playPlaylist(playlist.id);

        });

        // VIEW SONGS

        const viewButton = document.createElement("button");

        viewButton.className = "playlist-add-btn";

        viewButton.textContent = "📃 View Songs";

        viewButton.addEventListener("click", () => {

            togglePlaylistSongs(playlist.id);

        });

        // DELETE PLAYLIST

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";

        deleteButton.textContent = "🗑 Delete";

        deleteButton.addEventListener("click", () => {

            deletePlaylist(playlist.id);

        });

        actions.appendChild(playButton);
        actions.appendChild(viewButton);
        actions.appendChild(deleteButton);

        info.appendChild(title);
        info.appendChild(count);
        info.appendChild(actions);

        card.appendChild(cover);
        card.appendChild(info);

        const songContainer = document.createElement("div");

        songContainer.className = "playlist-song-list";

        songContainer.id = "playlist-songs-" + playlist.id;

        songContainer.style.display = "none";

        card.appendChild(songContainer);

        container.appendChild(card);

    });

}


// VIEW PLAYLIST SONGS

function togglePlaylistSongs(playlistId) {

    const playlist = playlists.find(
        item => item.id === playlistId
    );

    if (!playlist) return;

    const container = document.getElementById(
        "playlist-songs-" + playlistId
    );

    if (!container) return;

    if (container.style.display === "block") {

        container.style.display = "none";

        return;

    }

    container.innerHTML = "";

    if (playlist.songs.length === 0) {

        const empty = document.createElement("p");

        empty.textContent = "This playlist is empty. Add some songs! 🎵";

        container.appendChild(empty);

    }

    playlist.songs.forEach((song, index) => {

        const item = document.createElement("div");

        item.className = "queue-item";

        const title = document.createElement("span");

        title.textContent = "🎵 " + song.name;

        title.style.flex = "1";

        title.style.cursor = "pointer";

        title.addEventListener("click", () => {
            playMusicItem(song);
        });

        const removeButton = document.createElement("button");

        removeButton.textContent = "❌";

        removeButton.addEventListener("click", () => {

            removeSongFromPlaylist(
                playlistId,
                index
            );

        });

        item.appendChild(title);
        item.appendChild(removeButton);

        container.appendChild(item);

    });

    container.style.display = "block";

}


// REMOVE SONG FROM PLAYLIST

function removeSongFromPlaylist(playlistId, songIndex) {

    const playlist = playlists.find(
        item => item.id === playlistId
    );

    if (!playlist) return;

    playlist.songs.splice(songIndex, 1);

    savePlaylists();

    renderPlaylists();

    showToast("🗑 Song Removed");

}


// DELETE PLAYLIST

function deletePlaylist(playlistId) {

    const playlist = playlists.find(
        item => item.id === playlistId
    );

    if (!playlist) return;

    if (!confirm(`Delete "${playlist.name}"?`)) return;

    playlists = playlists.filter(
        item => item.id !== playlistId
    );

    savePlaylists();

    renderPlaylists();

    showToast("🗑 Playlist Deleted");

}


// PLAY ENTIRE PLAYLIST

function playPlaylist(playlistId) {

    const playlist = playlists.find(
        item => item.id === playlistId
    );

    if (!playlist || playlist.songs.length === 0) {

        showToast("⚠️ This playlist is empty");

        return;

    }

    activePlaylistId = playlistId;

    queue = playlist.songs.slice(1).map(song => ({ ...song }));

    saveQueue();

    renderQueue();

    updateQueueCount();

    playMusicItem(playlist.songs[0]);

    showToast("🎼 Playing " + playlist.name);

}


// =====================================
//          PLAY MUSIC ITEM
// =====================================

function playMusicItem(song) {

    if (song.type === "youtube") {

        playYoutube(song.videoId, song.name);

    } else {

        const index = songs.findIndex(
            item => item.url === song.url
        );

        playSong(song.url, song.name, index);

    }

}


// =====================================
//          LOCAL MUSIC PLAYER
// =====================================

function playSong(url, name, index) {

    clearInterval(ytProgressTimer);

    if (
        ytPlayer &&
        typeof ytPlayer.stopVideo === "function"
    ) {

        ytPlayer.stopVideo();

    }

    currentIndex = index;

    player.src = url;

    player.play().catch(error => {
        console.log("Audio playback error:", error);
    });

    songTitle.innerText = name;

    artistName.innerText = "JIVA Music";

    coverImg.src =
        "https://picsum.photos/80?random=" + Math.max(index, 0);

    playBtn.innerHTML = "⏸";

    saveRecentlyPlayed({

        type: "local",
        url,
        name,
        artist: "JIVA Music"

    });

}


// =====================================
//             PLAY / PAUSE
// =====================================

function togglePlay() {

    if (
        ytPlayer &&
        typeof ytPlayer.getPlayerState === "function"
    ) {

        const state = ytPlayer.getPlayerState();

        if (state === YT.PlayerState.PLAYING) {

            ytPlayer.pauseVideo();

            playBtn.innerHTML = "▶";

            return;

        }

        if (state === YT.PlayerState.PAUSED) {

            ytPlayer.playVideo();

            playBtn.innerHTML = "⏸";

            return;

        }

    }

    if (!player.src) return;

    if (player.paused) {

        player.play();

        playBtn.innerHTML = "⏸";

    } else {

        player.pause();

        playBtn.innerHTML = "▶";

    }

}


// =====================================
//              NEXT SONG
// =====================================

function nextSong() {

    if (queue.length > 0) {

        const next = queue.shift();

        saveQueue();

        renderQueue();

        updateQueueCount();

        playMusicItem(next);

        return;

    }

    if (songs.length === 0) return;

    if (isShuffle) {

        let random;

        do {

            random = Math.floor(
                Math.random() * songs.length
            );

        } while (
            random === currentIndex &&
            songs.length > 1
        );

        currentIndex = random;

    } else {

        currentIndex++;

        if (currentIndex >= songs.length) {
            currentIndex = 0;
        }

    }

    playSong(
        songs[currentIndex].url,
        songs[currentIndex].name,
        currentIndex
    );

}


// =====================================
//            PREVIOUS SONG
// =====================================

function prevSong() {

    if (songs.length === 0) return;

    currentIndex--;

    if (currentIndex < 0) {
        currentIndex = songs.length - 1;
    }

    playSong(
        songs[currentIndex].url,
        songs[currentIndex].name,
        currentIndex
    );

}


// =====================================
//                SHUFFLE
// =====================================

function shuffle() {

    isShuffle = !isShuffle;

    showToast(
        isShuffle
            ? "🔀 Shuffle On"
            : "🔀 Shuffle Off"
    );

}


// =====================================
//                 REPEAT
// =====================================

function repeatSong() {

    isRepeat = !isRepeat;

    player.loop = isRepeat;

    showToast(
        isRepeat
            ? "🔁 Repeat On"
            : "🔁 Repeat Off"
    );

}


// =====================================
//              FORMAT TIME
// =====================================

function formatTime(sec) {

    if (isNaN(sec)) return "0:00";

    let min = Math.floor(sec / 60);

    let s = Math.floor(sec % 60);

    if (s < 10) s = "0" + s;

    return min + ":" + s;

}


// =====================================
//              YOUTUBE PLAYER
// =====================================

function onYouTubeIframeAPIReady() {

    ytPlayer = new YT.Player("youtubePlayer", {

        width: "0",
        height: "0",

        videoId: "",

        playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0
        },

        events: {

            onReady: function () {

                console.log("YouTube Player Ready");

            },

            onStateChange: onYTStateChange,

            onError: function (e) {

                console.log("YT Error:", e.data);

            }

        }

    });

}


// =====================================
//           YOUTUBE STATE
// =====================================

function onYTStateChange(event) {

    if (event.data === YT.PlayerState.ENDED) {

        clearInterval(ytProgressTimer);

        if (isRepeat) {

            ytPlayer.seekTo(0, true);
            ytPlayer.playVideo();

            return;

        }

        nextSong();

    }

    if (event.data === YT.PlayerState.PLAYING) {

        playBtn.innerHTML = "⏸";

    }

    if (event.data === YT.PlayerState.PAUSED) {

        playBtn.innerHTML = "▶";

    }

}


// =====================================
//             PLAY YOUTUBE
// =====================================

function playYoutube(videoId, title) {

    if (!ytPlayer) {

        showToast("Player Not Ready");

        return;

    }

    player.pause();

    player.removeAttribute("src");

    player.load();

    ytPlayer.loadVideoById(videoId);

    songTitle.innerText = title;

    artistName.innerText = "YouTube";

    coverImg.src =
        "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg";

    playBtn.innerHTML = "⏸";

    saveRecentlyPlayed({

        type: "youtube",
        videoId,
        name: title,
        artist: "YouTube"

    });

    clearInterval(ytProgressTimer);

    ytProgressTimer = setInterval(updateYTProgress, 500);

}


// =====================================
//          YOUTUBE PROGRESS
// =====================================

function updateYTProgress() {

    if (!ytPlayer) return;

    const state = ytPlayer.getPlayerState();

    if (
        state !== YT.PlayerState.PLAYING &&
        state !== YT.PlayerState.PAUSED
    ) return;

    const current = ytPlayer.getCurrentTime();

    const total = ytPlayer.getDuration();

    if (total > 0) {

        progressBar.value = (current / total) * 100;

        currentTime.innerText = formatTime(current);

        duration.innerText = formatTime(total);

    }

}


// =====================================
//             SEARCH YOUTUBE
// =====================================

async function searchYouTube() {

    const query = document
        .getElementById("searchBox")
        .value
        .trim();

    if (query.length < 2) {

        youtubeResults.innerHTML = "";

        searchSongs();

        return;

    }

    try {

        const response = await fetch(
            `/youtube-search?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
            throw new Error("YouTube search failed");
        }

        const youtubeSongs = await response.json();

        youtubeResults.innerHTML = "";

        youtubeSongs.forEach(song => {

            const card = document.createElement("div");

            card.className = "song-card";

            const cover = document.createElement("div");

            cover.className = "cover";

            const image = document.createElement("img");

            image.src = song.thumbnail;
            image.alt = song.title;

            const playButton = document.createElement("button");

            playButton.className = "play-overlay";
            playButton.textContent = "▶";

            playButton.addEventListener("click", () => {

                playYoutube(song.videoId, song.title);

            });

            cover.appendChild(image);
            cover.appendChild(playButton);

            const info = document.createElement("div");

            info.className = "song-info";

            const title = document.createElement("h3");

            title.className = "song-name";
            title.textContent = song.title;

            const channel = document.createElement("p");

            channel.textContent = song.channel;

            const actions = document.createElement("div");

            actions.className = "song-actions";

            // QUEUE BUTTON

            const queueButton = document.createElement("button");

            queueButton.className = "queue-btn";
            queueButton.textContent = "➕ Queue";

            queueButton.addEventListener("click", () => {

                addYoutubeToQueue(
                    song.videoId,
                    song.title,
                    song.channel
                );

            });

            // FAVORITE BUTTON

            const favoriteButton = document.createElement("button");

            favoriteButton.className = "favorite-btn";

            favoriteButton.dataset.type = "youtube";
            favoriteButton.dataset.videoId = song.videoId;

            favoriteButton.addEventListener("click", () => {

                toggleFavorite(
                    "",
                    song.title,
                    "youtube",
                    song.videoId
                );

            });

            // PLAYLIST BUTTON

            const playlistButton = document.createElement("button");

            playlistButton.className = "playlist-add-btn";
            playlistButton.textContent = "🎼 Playlist";

            playlistButton.addEventListener("click", () => {

                addSongToPlaylist(
                    "",
                    song.title,
                    "youtube",
                    song.videoId,
                    song.channel
                );

            });

            actions.appendChild(queueButton);
            actions.appendChild(favoriteButton);
            actions.appendChild(playlistButton);

            info.appendChild(title);
            info.appendChild(channel);
            info.appendChild(actions);

            card.appendChild(cover);
            card.appendChild(info);

            youtubeResults.appendChild(card);

        });

        updateFavoriteButtons();

    } catch (error) {

        console.error(error);

        showToast("Unable to search YouTube");

    }

}


// =====================================
//          SEARCH DEBOUNCE
// =====================================

function searchYouTubeDebounced() {

    clearTimeout(timer);

    searchSongs();

    timer = setTimeout(searchYouTube, 500);

}


// =====================================
//             LOCAL PROGRESS
// =====================================

player.addEventListener("timeupdate", () => {

    if (!player.duration) return;

    progressBar.value =
        (player.currentTime / player.duration) * 100;

    currentTime.innerText =
        formatTime(player.currentTime);

    duration.innerText =
        formatTime(player.duration);

});


// =====================================
//                SEEK BAR
// =====================================

progressBar.addEventListener("input", () => {

    if (
        ytPlayer &&
        typeof ytPlayer.getPlayerState === "function"
    ) {

        const state = ytPlayer.getPlayerState();

        if (
            state === YT.PlayerState.PLAYING ||
            state === YT.PlayerState.PAUSED
        ) {

            const total = ytPlayer.getDuration();

            ytPlayer.seekTo(
                (progressBar.value / 100) * total,
                true
            );

            return;

        }

    }

    if (!player.duration) return;

    player.currentTime =
        (progressBar.value / 100) * player.duration;

});


// =====================================
//                 VOLUME
// =====================================

function setVolume(value) {

    player.volume = value;

    if (
        ytPlayer &&
        typeof ytPlayer.setVolume === "function"
    ) {

        ytPlayer.setVolume(value * 100);

    }

}


// =====================================
//                AUTO NEXT
// =====================================

player.addEventListener("ended", () => {

    if (isRepeat) return;

    nextSong();

});


// =====================================
//             ADD LOCAL QUEUE
// =====================================

function addToQueue(url, name) {

    queue.push({

        type: "local",
        url,
        name

    });

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🎵 Added To Queue");

}


// =====================================
//           ADD YOUTUBE QUEUE
// =====================================

function addYoutubeToQueue(videoId, title, channel) {

    queue.push({

        type: "youtube",
        videoId,
        title,
        name: title,
        artist: channel

    });

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🎵 Added To Queue");

}


// =====================================
//             PLAY QUEUE
// =====================================

function playQueueSong(index) {

    const song = queue[index];

    if (!song) return;

    playMusicItem(song);

}


// =====================================
//             REMOVE QUEUE
// =====================================

function removeQueue(index) {

    queue.splice(index, 1);

    saveQueue();

    renderQueue();

    updateQueueCount();

}


// =====================================
//              CLEAR QUEUE
// =====================================

function clearQueue() {

    queue = [];

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🗑 Queue Cleared");

}


// =====================================
//              RENDER QUEUE
// =====================================

function renderQueue() {

    const list = document.getElementById("queueList");

    if (!list) return;

    list.innerHTML = "";

    if (queue.length === 0) {

        list.innerHTML = `
            <p style="text-align:center;color:#999;">
                Queue is empty
            </p>
        `;

        return;

    }

    queue.forEach((song, index) => {

        const item = document.createElement("div");

        item.className = "queue-item";

        const info = document.createElement("div");

        info.style.flex = "1";
        info.style.cursor = "pointer";

        info.addEventListener("click", () => {
            playQueueSong(index);
        });

        const title = document.createElement("strong");

        title.textContent =
            (song.type === "youtube" ? "▶️ " : "🎵 ") +
            (song.name || song.title);

        const artist = document.createElement("small");

        artist.textContent = song.artist || "JIVA Music";

        info.appendChild(title);
        info.appendChild(document.createElement("br"));
        info.appendChild(artist);

        const removeButton = document.createElement("button");

        removeButton.textContent = "❌";

        removeButton.addEventListener("click", () => {
            removeQueue(index);
        });

        item.appendChild(info);
        item.appendChild(removeButton);

        list.appendChild(item);

    });

}


// =====================================
//              QUEUE PANEL
// =====================================

function toggleQueue() {

    document
        .getElementById("queuePanel")
        .classList.toggle("show");

}


// =====================================
//              QUEUE COUNT
// =====================================

function updateQueueCount() {

    const btn = document.querySelector(".queue-toggle");

    if (btn) {

        btn.innerHTML = `📃 Queue (${queue.length})`;

    }

}


// =====================================
//              SAVE QUEUE
// =====================================

function saveQueue() {

    localStorage.setItem(
        "jivaQueue",
        JSON.stringify(queue)
    );

}


// =====================================
//              LOAD QUEUE
// =====================================

function loadQueue() {

    queue = readStorage("jivaQueue");

    renderQueue();

    updateQueueCount();

}


// =====================================
//           SEARCH LOCAL SONGS
// =====================================

function searchSongs() {

    const value = document
        .getElementById("searchBox")
        .value
        .toLowerCase();

    document
        .querySelectorAll(".song-item")
        .forEach(card => {

            const text = card
                .querySelector(".song-name")
                .innerText
                .toLowerCase();

            card.style.display =
                text.includes(value) ? "block" : "none";

        });

}


// =====================================
//                 TOAST
// =====================================

function showToast(message) {

    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.innerText = message;

    toast.classList.add("show");

    setTimeout(() => {

        toast.classList.remove("show");

    }, 2000);

}


// =====================================
//               START APP
// =====================================

window.addEventListener("load", () => {

    loadQueue();

    loadRecentlyPlayed();

    loadFavorites();

    loadPlaylists();

    updateQueueCount();

});

function goHome(event) {
    event.preventDefault();

    const main = document.querySelector(".main");

    if (main) {
        main.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =====================================
             END OF FILE
======================================*/