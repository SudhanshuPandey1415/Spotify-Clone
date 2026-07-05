let currentSong = new Audio();
let songs;
let currFolder;
let currentMetadata = {};
let previousVolume = 10; // Store previous volume for mute toggle

// Cache DOM elements
const playBtn = document.getElementById("play");
const previousBtn = document.getElementById("previous");
const nextBtn = document.getElementById("next");
const seekbar = document.querySelector(".seekbar");
const circle = document.querySelector(".circle");
const songinfo = document.querySelector(".songinfo");
const songtime = document.querySelector(".songtime");
const volumeInput = document.getElementById("volumeSlider");
const volumeImg = document.querySelector(".volume>img");
const hamburger = document.querySelector(".hamburger");
const closeBtn = document.querySelector(".close");
const leftSidebar = document.querySelector(".left");
const songUL = document.querySelector(".songList ul");

function secondsToMinutesSeconds(seconds) {
    if (isNaN(seconds) || seconds < 0) {
        return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(remainingSeconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}

async function getSongs(folder) {
    try {
        currFolder = folder;
        const response = await fetch(`/${folder}/`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const text = await response.text();
        const div = document.createElement("div");
        div.innerHTML = text;
        const as = div.getElementsByTagName("a");
        songs = [];
        
        for (let index = 0; index < as.length; index++) {
            const element = as[index];
            if (element.href.endsWith(".mp3")) {
                songs.push(element.href.split(`/${folder}/`)[1]);
            }
        }

        songUL.innerHTML = "";
        const fragment = document.createDocumentFragment();
        
        for (const song of songs) {
            const li = document.createElement("li");
            li.innerHTML = `<img class="invert" width="34" src="img/music.svg" alt="Music icon">
                            <div class="info">
                                <div>${song.replaceAll("%20", " ")}</div>
                                <div>Artist</div>
                            </div>
                            <div class="playnow">
                                <span>Play Now</span>
                                <img class="invert" src="img/play.svg" alt="Play icon">
                            </div>`;
            li.addEventListener("click", () => {
                playMusic(li.querySelector(".info").firstElementChild.innerHTML.trim());
            });
            fragment.appendChild(li);
        }
        
        songUL.appendChild(fragment);
        return songs;
    } catch (error) {
        console.error("Error loading songs:", error);
        songUL.innerHTML = `<li style="color: red; padding: 20px;">Error loading songs. Make sure you're running on a local server.</li>`;
        return [];
    }
}

const playMusic = (track, pause = false) => {
    currentSong.src = `/${currFolder}/` + track;
    if (!pause) {
        currentSong.play();
        playBtn.src = "img/pause.svg";
    }
    songinfo.innerHTML = decodeURI(track);
    songtime.innerHTML = "00:00 / 00:00";
    
    // Update Now Playing card with current track
    const nowPlayingPlayBtn = document.getElementById("nowPlayingPlayBtn");
    if (nowPlayingPlayBtn) {
        nowPlayingPlayBtn.textContent = pause ? "▶" : "⏸";
        nowPlayingPlayBtn.style.color = pause ? "#b3b3b3" : "#1fdf64";
    }
    
    // Update track name in now playing
    const nowPlayingCard = document.querySelector(".nowPlayingCard");
    if (nowPlayingCard) {
        const trackNameElement = nowPlayingCard.querySelector("p[style*='font-weight']");
        if (trackNameElement) {
            trackNameElement.textContent = decodeURI(track);
        }
    }
    
    // Ensure buttons are synced with actual state
    syncPlayButtons();
};

async function displayAlbums() {
    try {
        const cardContainer = document.querySelector(".cardContainer");
        const response = await fetch(`/songs/`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const text = await response.text();
        const div = document.createElement("div");
        div.innerHTML = text;
        const anchors = div.getElementsByTagName("a");
        const fragment = document.createDocumentFragment();
        const seenFolders = new Set();
        
        for (let index = 0; index < anchors.length; index++) {
            const href = anchors[index].href;
            
            const match = href.match(/\/songs\/([^\/\?]+)\/?$/);
            
            if (!match) continue;
            
            let folder = match[1];
            
            if (folder === ".." || folder === "~" || folder === "songs" || 
                folder === "" || folder.includes(".htaccess") || 
                folder.includes("=")) continue;
            
            folder = decodeURIComponent(folder);
            
            if (seenFolders.has(folder)) continue;
            seenFolders.add(folder);
            
            try {
                const infoResponse = await fetch(`/songs/${folder}/info.json`);
                if (!infoResponse.ok) throw new Error("info.json not found");
                const metadata = await infoResponse.json();
                
                const card = document.createElement("div");
                card.className = "card";
                card.dataset.folder = folder;
                card.innerHTML = `
                <div class="card-image-wrapper">
                    <img src="/songs/${folder}/cover.jpg" alt="${metadata.title}">
                    <div class="play">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M5 20V4L19 12L5 20Z" stroke="#000" fill="#000" stroke-width="1.5" stroke-linejoin="round" />
                        </svg>
                    </div>
                </div>
                <div class="card-text">
                    <h2>${metadata.title}</h2>
                    <p>${metadata.description}</p>
                </div>
                `;
                
                card.addEventListener("click", async () => {
                    console.log("Fetching Songs from", folder);
                    songs = await getSongs(`songs/${folder}`);
                    if (songs.length > 0) {
                        playMusic(songs[0]);
                        // Update Now Playing section when album changes
                        await displayNowPlaying(folder);
                    }
                });
                
                fragment.appendChild(card);
            } catch (err) {
                console.warn(`Could not load metadata for ${folder}:`, err);
            }
        }
        
        cardContainer.appendChild(fragment);
    } catch (error) {
        console.error("Error displaying albums:", error);
        const cardContainer = document.querySelector(".cardContainer");
        cardContainer.innerHTML = `<div style="color: red; padding: 20px; width: 100%;">Error loading albums. Make sure you're running on a local server.</div>`;
    }
}

async function displayNowPlaying(folder) {
    try {
        const nowPlayingCard = document.querySelector(".nowPlayingCard");
        const infoResponse = await fetch(`/songs/${folder}/info.json`);
        if (!infoResponse.ok) throw new Error("info.json not found");
        const metadata = await infoResponse.json();
        
        // Store metadata globally for updates
        currentMetadata = { folder, ...metadata };
        
        // Initial display
        refreshNowPlayingDisplay();
    } catch (error) {
        console.error("Error displaying now playing:", error);
    }
}

function refreshNowPlayingDisplay() {
    if (!currentMetadata.folder) return;
    
    const currentTrack = currentSong.src.split("/").pop();
    updateNowPlayingDisplay(currentMetadata.folder, currentMetadata, currentTrack);
}

function updateNowPlayingDisplay(folder, metadata, currentTrack) {
    const nowPlayingCard = document.querySelector(".nowPlayingCard");
    const isPlaying = !currentSong.paused;
    const playIcon = isPlaying ? "⏸" : "▶";
    
    nowPlayingCard.innerHTML = `
        <img src="/songs/${folder}/cover.jpg" alt="${metadata.title}" style="width: 100%; height: auto; display: block;">
        <div class="nowPlayingInfo">
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                <button id="nowPlayingPlayBtn" style="background: none; border: none; color: #1fdf64; font-size: 14px; cursor: pointer; padding: 3px;">
                    ${playIcon}
                </button>
                <h3 style="margin: 0; color: #1fdf64; flex: 1; font-size: 12px;">Now Playing</h3>
            </div>
            <p style="font-size: 11px; font-weight: bold; margin: 3px 0; color: white;">${currentTrack ? currentTrack.replaceAll("%20", " ") : "No track"}</p>
            <p style="font-size: 9px; color: #b3b3b3; margin: 0;">${metadata.title}</p>
        </div>
    `;
    
    // Add click handler to play/pause button
    const playBtn = document.getElementById("nowPlayingPlayBtn");
    if (playBtn) {
        playBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (currentSong.paused) {
                currentSong.play();
            } else {
                currentSong.pause();
            }
            // Sync both buttons with actual audio state
            syncPlayButtons();
        });
    }
    
    // Make entire card clickable to play album
    nowPlayingCard.style.cursor = "pointer";
    nowPlayingCard.addEventListener("click", async (e) => {
        if (e.target.tagName !== "BUTTON") {
            songs = await getSongs(`songs/${folder}`);
            if (songs.length > 0) {
                playMusic(songs[0]);
            }
        }
    });
}

// Helper function to sync both play buttons with actual audio state
const syncPlayButtons = () => {
    if (currentSong.paused) {
        // Song is paused - show play icon
        playBtn.src = "img/play.svg";
        const nowPlayingPlayBtn = document.getElementById("nowPlayingPlayBtn");
        if (nowPlayingPlayBtn) {
            nowPlayingPlayBtn.textContent = "▶";
            nowPlayingPlayBtn.style.color = "#b3b3b3";
        }
    } else {
        // Song is playing - show pause icon
        playBtn.src = "img/pause.svg";
        const nowPlayingPlayBtn = document.getElementById("nowPlayingPlayBtn");
        if (nowPlayingPlayBtn) {
            nowPlayingPlayBtn.textContent = "⏸";
            nowPlayingPlayBtn.style.color = "#1fdf64";
        }
    }
};

async function getAllAlbums() {
    try {
        const response = await fetch(`/songs/`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const text = await response.text();
        const div = document.createElement("div");
        div.innerHTML = text;
        const anchors = div.getElementsByTagName("a");
        const albums = [];
        const seenFolders = new Set();
        
        for (let index = 0; index < anchors.length; index++) {
            const href = anchors[index].href;
            
            const match = href.match(/\/songs\/([^\/\?]+)\/?$/);
            
            if (!match) continue;
            
            let folderName = match[1];
            
            if (folderName === ".." || folderName === "~" || folderName === "songs" || 
                folderName === "" || folderName.includes(".htaccess") || 
                folderName.includes("=")) continue;
            
            folderName = decodeURIComponent(folderName);
            
            if (seenFolders.has(folderName)) continue;
            seenFolders.add(folderName);
            
            albums.push(folderName);
        }
        
        return albums;
    } catch (error) {
        console.error("Error getting albums:", error);
        return [];
    }
}

async function main() {
    try {
        const albums = await getAllAlbums();
        
        if (albums.length === 0) {
            const errorMsg = "No albums found in songs folder";
            const cardContainer = document.querySelector(".cardContainer");
            cardContainer.innerHTML = `<div style="color: #ff4444; padding: 20px; width: 100%;">${errorMsg}</div>`;
            const nowPlayingCard = document.querySelector(".nowPlayingCard");
            nowPlayingCard.innerHTML = `<div style="color: #ff4444; padding: 20px;">No albums available</div>`;
            return;
        }
        
        const currentFolder = `songs/${albums[0]}`;
        const firstAlbum = albums[0];
        
        await getSongs(currentFolder);
        if (songs.length > 0) {
            playMusic(songs[0], true);
        }

        await displayNowPlaying(firstAlbum);
        await displayAlbums();

        playBtn.addEventListener("click", () => {
            if (currentSong.paused) {
                currentSong.play();
            } else {
                currentSong.pause();
            }
            syncPlayButtons();
        });

        currentSong.addEventListener("timeupdate", () => {
            songtime.innerHTML = `${secondsToMinutesSeconds(currentSong.currentTime)} / ${secondsToMinutesSeconds(currentSong.duration)}`;
            circle.style.left = (currentSong.currentTime / currentSong.duration) * 100 + "%";
        });

        currentSong.addEventListener("ended", () => {
            if (nextBtn) {
                const currentTrack = currentSong.src.split("/").slice(-1)[0];
                let index = songs.indexOf(currentTrack);
                if (index + 1 < songs.length) {
                    playMusic(songs[index + 1]);
                    refreshNowPlayingDisplay();
                }
            }
        });

        seekbar.addEventListener("click", e => {
            const percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
            circle.style.left = percent + "%";
            currentSong.currentTime = ((currentSong.duration) * percent) / 100;
        });

        hamburger.addEventListener("click", () => {
            leftSidebar.style.left = "0";
        });

        closeBtn.addEventListener("click", () => {
            leftSidebar.style.left = "-120%";
        });

        previousBtn.addEventListener("click", () => {
            currentSong.pause();
            const currentTrack = currentSong.src.split("/").slice(-1)[0];
            let index = songs.indexOf(currentTrack);
            if (index - 1 >= 0) {
                playMusic(songs[index - 1]);
                refreshNowPlayingDisplay();
            }
        });

        volumeInput.addEventListener("input", (e) => {
            const volume = parseInt(e.target.value) / 100;
            currentSong.volume = volume;
            if (volume > 0) {
                volumeImg.src = volumeImg.src.replace("mute.svg", "volume.svg");
                previousVolume = e.target.value;
            } else {
                volumeImg.src = volumeImg.src.replace("volume.svg", "mute.svg");
            }
        });

        volumeImg.addEventListener("click", () => {
            if (volumeImg.src.includes("volume.svg")) {
                volumeImg.src = volumeImg.src.replace("volume.svg", "mute.svg");
                currentSong.volume = 0;
                volumeInput.value = 0;
            } else {
                volumeImg.src = volumeImg.src.replace("mute.svg", "volume.svg");
                currentSong.volume = parseInt(previousVolume) / 100;
                volumeInput.value = previousVolume;
            }
        });
    } catch (error) {
        console.error("Error in main:", error);
    }
}

// Initialize app when DOM is ready
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
} else {
    main();
} 