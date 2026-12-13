/* =====================================
        JIVA MUSIC PLAYER
              PART 1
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

// ================= BUILD PLAYLIST =================

document.querySelectorAll(".play-overlay").forEach(btn => {

    if (btn.dataset.url) {

        songs.push({

            url: btn.dataset.url,
            name: btn.dataset.name

        });

    }

});

// ================= PLAY LOCAL SONG =================

function playSong(url, name, index){

    clearInterval(ytProgressTimer);

    if(ytPlayer &&
       typeof ytPlayer.stopVideo === "function"){

        ytPlayer.stopVideo();

    }

    currentIndex = index;

    player.src = url;

    player.play();

    songTitle.innerText = name;

    artistName.innerText = "JIVA Music";

    coverImg.src =
    "https://picsum.photos/80?random="+index;

    playBtn.innerHTML="⏸";

}

// ================= PLAY / PAUSE =================

function togglePlay(){

    // -------- YouTube ----------

    if(ytPlayer &&
       typeof ytPlayer.getPlayerState==="function"){

        const state = ytPlayer.getPlayerState();

        if(state===YT.PlayerState.PLAYING){

            ytPlayer.pauseVideo();

            playBtn.innerHTML="▶";

            return;

        }

        if(state===YT.PlayerState.PAUSED){

            ytPlayer.playVideo();

            playBtn.innerHTML="⏸";

            return;

        }

    }

    // -------- Local ----------

    if(!player.src) return;

    if(player.paused){

        player.play();

        playBtn.innerHTML="⏸";

    }

    else{

        player.pause();

        playBtn.innerHTML="▶";

    }

}

// ================= NEXT =================

function nextSong(){

    if(songs.length===0) return;

    if(isShuffle){

        let random;

        do{

            random=Math.floor(

                Math.random()*songs.length

            );

        }

        while(

            random===currentIndex

            &&

            songs.length>1

        );

        currentIndex=random;

    }

    else{

        currentIndex++;

        if(currentIndex>=songs.length){

            currentIndex=0;

        }

    }

    playSong(

        songs[currentIndex].url,

        songs[currentIndex].name,

        currentIndex

    );

}

// ================= PREVIOUS =================

function prevSong(){

    if(songs.length===0) return;

    currentIndex--;

    if(currentIndex<0){

        currentIndex=songs.length-1;

    }

    playSong(

        songs[currentIndex].url,

        songs[currentIndex].name,

        currentIndex

    );

}

// ================= SHUFFLE =================

function shuffle(){

    isShuffle=!isShuffle;

    showToast(

        isShuffle

        ?

        "🔀 Shuffle On"

        :

        "🔀 Shuffle Off"

    );

}

// ================= REPEAT =================

function repeatSong(){

    isRepeat=!isRepeat;

    player.loop=isRepeat;

    showToast(

        isRepeat

        ?

        "🔁 Repeat On"

        :

        "🔁 Repeat Off"

    );

}

// ================= FORMAT TIME =================

function formatTime(sec){

    if(isNaN(sec))

        return "0:00";

    let min=Math.floor(sec/60);

    let s=Math.floor(sec%60);

    if(s<10)

        s="0"+s;

    return min+":"+s;

}

/* =====================================
        JIVA MUSIC PLAYER
              PART 2
======================================*/


/* ===========================
   YOUTUBE PLAYER
=========================== */

function onYouTubeIframeAPIReady(){

    ytPlayer = new YT.Player("youtubePlayer",{

        width:"0",
        height:"0",

        videoId:"",

        playerVars:{
            autoplay:1,
            controls:0,
            rel:0
        },

        events:{

            onReady:function(){

                console.log("YouTube Player Ready");

            },

            onStateChange:onYTStateChange,

            onError:function(e){

                console.log("YT Error :",e.data);

            }

        }

    });

}


/* ===========================
   YOUTUBE STATE
=========================== */

function onYTStateChange(event){

    // Song End

    if(event.data===YT.PlayerState.ENDED){

        clearInterval(ytProgressTimer);

        if(queue.length>0){

            playQueueSong(0);

            queue.shift();

            renderQueue();

        }

        else{

            nextSong();

        }

    }

}


/* ===========================
   PLAY YOUTUBE
=========================== */

function playYoutube(videoId,title){

    if(!ytPlayer){

        showToast("Player Not Ready");

        return;

    }

    // Stop Local Audio

    player.pause();

    player.removeAttribute("src");

    player.load();

    // Play YouTube

    ytPlayer.loadVideoById(videoId);

    // Update UI

    songTitle.innerText=title;

    artistName.innerText="YouTube";

    coverImg.src=
    "https://i.ytimg.com/vi/"+videoId+"/hqdefault.jpg";

    playBtn.innerHTML="⏸";

    // Start Progress Timer

    clearInterval(ytProgressTimer);

    ytProgressTimer=setInterval(updateYTProgress,500);

}


/* ===========================
   UPDATE YOUTUBE PROGRESS
=========================== */

function updateYTProgress(){

    if(!ytPlayer) return;

    const state=ytPlayer.getPlayerState();

    if(
        state!==YT.PlayerState.PLAYING &&
        state!==YT.PlayerState.PAUSED
    ){
        return;
    }

    const current=ytPlayer.getCurrentTime();

    const total=ytPlayer.getDuration();

    if(total>0){

        progressBar.value=

        (current/total)*100;

        currentTime.innerText=

        formatTime(current);

        duration.innerText=

        formatTime(total);

    }

}


/* ===========================
   SEARCH YOUTUBE
=========================== */

async function searchYouTube(){

    const query=document
    .getElementById("searchBox")
    .value
    .trim();

    if(query.length<2){

        youtubeResults.innerHTML="";

        searchSongs();

        return;

    }

    const response=await fetch(

        `/youtube-search?q=${encodeURIComponent(query)}`

    );

    const youtubeSongs=await response.json();

    youtubeResults.innerHTML="";

    youtubeSongs.forEach(song=>{

        youtubeResults.innerHTML+=`

<div class="song-card">

<div class="cover">

<img
src="${song.thumbnail}"
alt="${song.title}">

<button
class="play-overlay"

onclick="playYoutube(
'${song.videoId}',
'${song.title.replace(/'/g,"\\'")}'
)">

▶

</button>

</div>

<div class="song-info">

<h3 class="song-name">

${song.title}

</h3>

<p>

${song.channel}

</p>

<div class="song-actions">

<button

class="queue-btn"

onclick="addYoutubeToQueue(

'${song.videoId}',

'${song.title.replace(/'/g,"\\'")}',

'${song.channel.replace(/'/g,"\\'")}'

)">

➕ Queue

</button>

</div>

</div>

</div>

`;

    });

}


/* ===========================
   SEARCH LOCAL + YOUTUBE
=========================== */

function searchYouTubeDebounced(){

    clearTimeout(timer);

    searchSongs();

    timer=setTimeout(

        searchYouTube,

        500

    );

}

/* =====================================
        JIVA MUSIC PLAYER
              PART 3
======================================*/


/* ===========================
   LOCAL PROGRESS BAR
=========================== */

player.addEventListener("timeupdate",()=>{

    if(!player.duration) return;

    progressBar.value=

    (player.currentTime/player.duration)*100;

    currentTime.innerText=

    formatTime(player.currentTime);

    duration.innerText=

    formatTime(player.duration);

});


/* ===========================
   SEEK BAR
=========================== */

progressBar.addEventListener("input",()=>{

    // YouTube Active

    if(

        ytPlayer &&

        typeof ytPlayer.getPlayerState==="function"

    ){

        const state=ytPlayer.getPlayerState();

        if(

            state===YT.PlayerState.PLAYING ||

            state===YT.PlayerState.PAUSED

        ){

            const total=

            ytPlayer.getDuration();

            ytPlayer.seekTo(

                (progressBar.value/100)*total,

                true

            );

            return;

        }

    }

    // Local Song

    if(!player.duration) return;

    player.currentTime=

    (progressBar.value/100)

    *

    player.duration;

});


/* ===========================
   VOLUME
=========================== */

function setVolume(value){

    // Local

    player.volume=value;

    // YouTube

    if(

        ytPlayer &&

        typeof ytPlayer.setVolume==="function"

    ){

        ytPlayer.setVolume(

            value*100

        );

    }

}


/* ===========================
   AUTO NEXT
=========================== */

player.addEventListener("ended",()=>{

    if(queue.length>0){

        playQueueSong(0);

        queue.shift();

        saveQueue();

        renderQueue();

        updateQueueCount();

        return;

    }

    if(isRepeat){

        player.play();

        return;

    }

    nextSong();

});


/* ===========================
   ADD LOCAL QUEUE
=========================== */

function addToQueue(url,name){

    queue.push({

        type:"local",

        url:url,

        name:name

    });

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🎵 Added To Queue");

}


/* ===========================
   ADD YOUTUBE QUEUE
=========================== */

function addYoutubeToQueue(

videoId,

title,

channel

){

    queue.push({

        type:"youtube",

        videoId:videoId,

        title:title,

        artist:channel

    });

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🎵 Added To Queue");

}


/* ===========================
   PLAY QUEUE SONG
=========================== */

function playQueueSong(index){

    const song=

    queue[index];

    if(song.type==="youtube"){

        playYoutube(

            song.videoId,

            song.title

        );

    }

    else{

        playSong(

            song.url,

            song.name,

            0

        );

    }

}


/* ===========================
   REMOVE QUEUE SONG
=========================== */

function removeQueue(index){

    queue.splice(index,1);

    saveQueue();

    renderQueue();

    updateQueueCount();

}


/* ===========================
   CLEAR QUEUE
=========================== */

function clearQueue(){

    queue=[];

    saveQueue();

    renderQueue();

    updateQueueCount();

    showToast("🗑 Queue Cleared");

}

/* =====================================
        JIVA MUSIC PLAYER
              PART 4
======================================*/


/* ===========================
   RENDER QUEUE
=========================== */

function renderQueue(){

    const list=document.getElementById("queueList");

    if(!list) return;

    if(queue.length===0){

        list.innerHTML=`
        <p style="text-align:center;color:#999;">
            Queue is empty
        </p>
        `;

        return;

    }

    list.innerHTML="";

    queue.forEach((song,index)=>{

        list.innerHTML+=`

<div class="queue-item">

    <div
        style="flex:1;cursor:pointer;"
        onclick="playQueueSong(${index})">

        <strong>

        ${song.type==="youtube" ? "▶️" : "🎵"}

        ${song.name || song.title}

        </strong>

        <br>

        <small>

        ${song.artist || "JIVA Music"}

        </small>

    </div>

    <button
    onclick="removeQueue(${index})">

        ❌

    </button>

</div>

`;

    });

}


/* ===========================
   QUEUE PANEL
=========================== */

function toggleQueue(){

    document

    .getElementById("queuePanel")

    .classList.toggle("show");

}


/* ===========================
   QUEUE COUNT
=========================== */

function updateQueueCount(){

    const btn=

    document.querySelector(".queue-toggle");

    if(btn){

        btn.innerHTML=

        `📃 Queue (${queue.length})`;

    }

}


/* ===========================
   SAVE QUEUE
=========================== */

function saveQueue(){

    localStorage.setItem(

        "jivaQueue",

        JSON.stringify(queue)

    );

}


/* ===========================
   LOAD QUEUE
=========================== */

function loadQueue(){

    const saved=

    localStorage.getItem("jivaQueue");

    if(saved){

        queue=

        JSON.parse(saved);

    }

    renderQueue();

    updateQueueCount();

}


/* ===========================
   SEARCH LOCAL SONGS
=========================== */

function searchSongs(){

    const value=

    document

    .getElementById("searchBox")

    .value

    .toLowerCase();

    document

    .querySelectorAll(".song-item")

    .forEach(card=>{

        const text=

        card

        .querySelector(".song-name")

        .innerText

        .toLowerCase();

        card.style.display=

        text.includes(value)

        ?

        "block"

        :

        "none";

    });

}


/* ===========================
   TOAST
=========================== */

function showToast(message){

    const toast=

    document.getElementById("toast");

    if(!toast) return;

    toast.innerText=message;

    toast.classList.add("show");

    setTimeout(()=>{

        toast.classList.remove("show");

    },2000);

}


/* ===========================
   START APP
=========================== */

window.addEventListener("load",()=>{

    loadQueue();

    updateQueueCount();

});


/* ===========================
   END OF FILE
=========================== */