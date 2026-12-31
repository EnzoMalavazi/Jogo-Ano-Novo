import { db, auth } from "./firebase-config.js";

import {
    ref,
    push,
    set
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";


const songs =[
  { id: 1, name: "Hound Dog", artist: "Elvis Presley", year: 1956, file: "music/001-elvis-presley-hound-dog.mp3" },
  { id: 2, name: "Johnny B. Goode", artist: "Chuck Berry", year: 1958, file: "music/002-chuck-berry-johnny-b-goode.mp3" },
  { id: 3, name: "Stand by Me", artist: "Ben E. King", year: 1961, file: "music/003-ben-e-king-stand-by-me.mp3" },
  { id: 4, name: "Mas, Que Nada!", artist: "Jorge Ben Jor", year: 1963, file: "music/004-jorge-ben-jor-mas-que-nada.mp3" },
  { id: 5, name: "Hey Jude", artist: "The Beatles", year: 1968, file: "music/005-the-beatles-hey-jude.mp3" },
  { id: 6, name: "Imagine", artist: "John Lennon", year: 1971, file: "music/006-john-lennon-imagine.mp3" },
  { id: 7, name: "Não Quero Dinheiro (Só Quero Amar)", artist: "Tim Maia", year: 1971, file: "music/007-tim-maia-nao-quero-dinheiro.mp3" },
  { id: 8, name: "Bohemian Rhapsody", artist: "Queen", year: 1975, file: "music/008-queen-bohemian-rhapsody.mp3" },
  { id: 9, name: "Dancing Queen", artist: "ABBA", year: 1976, file: "music/009-abba-dancing-queen.mp3" },
  { id: 10, name: "Stayin' Alive", artist: "Bee Gees", year: 1977, file: "music/010-bee-gees-stayin-alive.mp3" },

  { id: 11, name: "I Will Survive", artist: "Gloria Gaynor", year: 1978, file: "music/011-gloria-gaynor-i-will-survive.mp3" },
  { id: 12, name: "Thriller", artist: "Michael Jackson", year: 1982, file: "music/012-michael-jackson-thriller.mp3" },
  { id: 13, name: "Billie Jean", artist: "Michael Jackson", year: 1983, file: "music/013-michael-jackson-billie-jean.mp3" },
  { id: 14, name: "Sweet Dreams (Are Made of This)", artist: "Eurythmics", year: 1983, file: "music/014-eurythmics-sweet-dreams.mp3" },
  { id: 15, name: "Take On Me", artist: "a-ha", year: 1985, file: "music/015-a-ha-take-on-me.mp3" },
  { id: 16, name: "Livin' on a Prayer", artist: "Bon Jovi", year: 1986, file: "music/016-bon-jovi-livin-on-a-prayer.mp3" },
  { id: 17, name: "Tempo Perdido", artist: "Legião Urbana", year: 1986, file: "music/017-legiao-urbana-tempo-perdido.mp3" },
  { id: 18, name: "Never Gonna Give You Up", artist: "Rick Astley", year: 1987, file: "music/018-rick-astley-never-gonna-give-you-up.mp3" },
  { id: 19, name: "Sweet Child O' Mine", artist: "Guns N' Roses", year: 1987, file: "music/019-guns-n-roses-sweet-child-o-mine.mp3" },
  { id: 20, name: "Like a Prayer", artist: "Madonna", year: 1989, file: "music/020-madonna-like-a-prayer.mp3" },

  { id: 21, name: "Evidências", artist: "Chitãozinho & Xororó", year: 1990, file: "music/021-chitaozinho-xororo-evidencias.mp3" },
  { id: 22, name: "Smells Like Teen Spirit", artist: "Nirvana", year: 1991, file: "music/022-nirvana-smells-like-teen-spirit.mp3" },
  { id: 23, name: "Wonderwall", artist: "Oasis", year: 1995, file: "music/023-oasis-wonderwall.mp3" },
  { id: 24, name: "Pelados em Santos", artist: "Mamonas Assassinas", year: 1995, file: "music/024-mamonas-assassinas-pelados-em-santos.mp3" },
  { id: 25, name: "Wannabe", artist: "Spice Girls", year: 1996, file: "music/025-spice-girls-wannabe.mp3" },
  { id: 26, name: "...Baby One More Time", artist: "Britney Spears", year: 1998, file: "music/026-britney-spears-baby-one-more-time.mp3" },
  { id: 27, name: "I Want It That Way", artist: "Backstreet Boys", year: 1999, file: "music/027-backstreet-boys-i-want-it-that-way.mp3" },
  { id: 28, name: "Anna Júlia", artist: "Los Hermanos", year: 1999, file: "music/028-los-hermanos-anna-julia.mp3" },
  { id: 29, name: "In the End", artist: "Linkin Park", year: 2000, file: "music/029-linkin-park-in-the-end.mp3" },
  { id: 30, name: "Ragatanga", artist: "Rouge", year: 2002, file: "music/030-rouge-ragatanga.mp3" },

  { id: 31, name: "Hey Ya!", artist: "OutKast", year: 2003, file: "music/031-outkast-hey-ya.mp3" },
  { id: 32, name: "Crazy in Love", artist: "Beyoncé feat. Jay-Z", year: 2003, file: "music/032-beyonce-crazy-in-love.mp3" },
  { id: 33, name: "Hips Don't Lie", artist: "Shakira feat. Wyclef Jean", year: 2006, file: "music/033-shakira-hips-dont-lie.mp3" },
  { id: 34, name: "Umbrella", artist: "Rihanna feat. Jay-Z", year: 2007, file: "music/034-rihanna-umbrella.mp3" },
  { id: 35, name: "Viva la Vida", artist: "Coldplay", year: 2008, file: "music/035-coldplay-viva-la-vida.mp3" },
  { id: 36, name: "Poker Face", artist: "Lady Gaga", year: 2008, file: "music/036-lady-gaga-poker-face.mp3" },
  { id: 37, name: "Rolling in the Deep", artist: "Adele", year: 2010, file: "music/037-adele-rolling-in-the-deep.mp3" },
  { id: 38, name: "Ai Se Eu Te Pego!", artist: "Michel Teló", year: 2011, file: "music/038-michel-telo-ai-se-eu-te-pego.mp3" },
  { id: 39, name: "Gangnam Style", artist: "PSY", year: 2012, file: "music/039-psy-gangnam-style.mp3" },
  { id: 40, name: "Show das Poderosas", artist: "Anitta", year: 2013, file: "music/040-anitta-show-das-poderosas.mp3" },

  { id: 41, name: "Uptown Funk", artist: "Mark Ronson feat. Bruno Mars", year: 2014, file: "music/041-uptown-funk.mp3" },
  { id: 42, name: "Shake It Off", artist: "Taylor Swift", year: 2014, file: "music/042-taylor-swift-shake-it-off.mp3" },
  { id: 43, name: "Shape of You", artist: "Ed Sheeran", year: 2017, file: "music/043-ed-sheeran-shape-of-you.mp3" },
  { id: 44, name: "Despacito", artist: "Luis Fonsi feat. Daddy Yankee", year: 2017, file: "music/044-despacito.mp3" },
  { id: 45, name: "bad guy", artist: "Billie Eilish", year: 2019, file: "music/045-billie-eilish-bad-guy.mp3" },
  { id: 46, name: "Blinding Lights", artist: "The Weeknd", year: 2019, file: "music/046-the-weeknd-blinding-lights.mp3" },
  { id: 47, name: "Levitating", artist: "Dua Lipa", year: 2020, file: "music/047-dua-lipa-levitating.mp3" },
  { id: 48, name: "As It Was", artist: "Harry Styles", year: 2022, file: "music/048-harry-styles-as-it-was.mp3" },
  { id: 49, name: "Flowers", artist: "Miley Cyrus", year: 2023, file: "music/049-miley-cyrus-flowers.mp3" },
  { id: 50, name: "Espresso", artist: "Sabrina Carpenter", year: 2024, file: "music/050-sabrina-carpenter-espresso.mp3" }
];

window.songs = songs;
const time = [];

function initializeTimeline(){
  while(time.length < 3 ){
        let card_music = Math.floor(Math.random() * songs.length); 
        if(!time.some(song => song.name === songs[card_music].name && song.year === songs[card_music].year)){
            time.push({ id: songs[card_music].id, name: songs[card_music].name, year: songs[card_music].year}) 
        }   
    }
    time.sort((a,b) => a.year - b.year);
    console.log(time);
    time.forEach(song => usedSongs.add(song.id));
    console.log(usedSongs)
}

function renderTime(){
    const timeline = document.querySelector('.musicard');
    timeline.replaceChildren();
    for(let i = 0; i < time.length; i++){
            const div = document.createElement('div');
            div.className = 'card';
            const title = document.createElement('h3');
            const p = document.createElement('p');
            div.appendChild(title);
            div.appendChild(p);
            timeline.appendChild(div); 
            title.textContent = time[i].name;
            p.textContent = time[i].year;
    }
    return time
}
let currentRound = 0;
let currentSong = null;
let currentStatus = 'waiting';
const usedSongs = new Set();

function startRound(){
    // Sortear uma música ainda não utilizada e iniciar a rodada
    const dispSongs = songs.filter(song => !usedSongs.has(song.id));
    const nxtSong = Math.floor(Math.random() * dispSongs);
    currentSong =  dispSongs[nxtSong]; 
    currentRound ++;
    currentStatus = 'collecting';
    usedSongs.add(currentSong.id);
}




function sendGuess(){
    // Receber o nome da música e a posição escolhida pelo jogador
    return 0;
}

function revealResults(){
    // Encerrar os palpites, verificar as respostas e calcular os pontos
    return 0;
}

function nextRound(){ 
    // Adicionar a música revelada à timeline e preparar a próxima rodada
    return 0;
}



initializeTimeline();
renderTime();