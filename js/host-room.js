import { db, auth } from "./firebase-config.js";
import { ref, get, onValue, set, update, runTransaction } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { sortTimeline, startingTimeline, pickRandom, evaluateGuess } from "./game.js";

const roomId = new URLSearchParams(location.search).get("room");
const catalog = window.songs || [];
const els = {
  info: document.getElementById("roomInfo"),
  share: document.getElementById("shareRoomLink"),
  players: document.getElementById("roomPlayers"),
  timeline: document.querySelector(".musicard"),
  round: document.getElementById("rounds"),
  start: document.getElementById("startRound"),
  reveal: document.getElementById("revealResults"),
  next: document.getElementById("nextRound"),
  results: document.getElementById("resultsPanel"),
  audio: document.getElementById("roundAudio")
};
let currentRoom = null;
let currentGuesses = {};
let unsubscribeGuesses = null;
let busy = false;

function status(message) {
  if (els.info) els.info.textContent = message;
  console.log(message);
}
function setBusy(value) {
  busy = value;
  updateButtons();
}
function updateButtons() {
  const stage = currentRoom?.roundStatus;
  if (els.start) els.start.disabled = busy || stage !== "waiting";
  if (els.reveal) els.reveal.disabled = busy || stage !== "collecting";
  if (els.next) els.next.disabled = busy || stage !== "revealed";
}
function drawTimeline(cards) {
  if (!els.timeline) return;
  els.timeline.replaceChildren();
  for (const song of sortTimeline(cards)) {
    const card = document.createElement("div");
    card.className = "card";
    const note = document.createElement("span");
    note.textContent = "♫";
    note.className = "card-icon";
    const title = document.createElement("h3");
    title.textContent = song.name;
    const year = document.createElement("p");
    year.textContent = song.year;
    card.append(note, title, year);
    els.timeline.append(card);
  }
}
function drawPlayers() {
  if (!els.players || !currentRoom) return;
  els.players.replaceChildren();
  const players = Object.entries(currentRoom.players || {});
  for (const [uid, player] of players) {
    const line = document.createElement("div");
    const answered = currentGuesses[uid]?.round === currentRoom.currentRound;
    line.textContent = `${player.name} — ${player.score} pontos${currentRoom.roundStatus === "collecting" ? (answered ? " ✓ Enviado" : " · Aguardando") : ""}`;
    els.players.append(line);
  }
}
function drawResults() {
  if (!els.results) return;
  els.results.replaceChildren();
  const result = currentRoom?.lastResult;
  if (currentRoom?.roundStatus !== "revealed" || result?.round !== currentRoom.currentRound) return;
  const heading = document.createElement("h3");
  heading.textContent = `${result.song.name} — ${result.song.year}`;
  els.results.append(heading);
  for (const entry of Object.values(result.scores || {})) {
    const line = document.createElement("p");
    line.textContent = `${entry.name}: ${entry.answered ? entry.guessName : "Sem resposta"} | ${entry.delta >= 0 ? "+" : ""}${entry.delta} pontos (total ${entry.score})`;
    els.results.append(line);
  }
}
function watchGuesses() {
  unsubscribeGuesses?.();
  unsubscribeGuesses = onValue(ref(db, `roomGuesses/${roomId}`), snap => {
    currentGuesses = snap.val() || {};
    drawPlayers();
  }, error => status(`Erro ao ler palpites: ${error.message}`));
}
function renderRoom(room) {
  currentRoom = room;
  if (els.round) els.round.textContent = String(room.currentRound || 0).padStart(2, "0");
  drawTimeline(room.timeline || []);
  drawPlayers();
  drawResults();
  updateButtons();
}

async function connectHost() {
  if (!roomId) { status("Crie uma sala no lobby primeiro."); return; }
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) { status("Sessão do anfitrião não encontrada. Volte ao lobby."); return; }
  const roomRef = ref(db, `rooms/${roomId}`);
  const snap = await get(roomRef);
  if (!snap.exists() || snap.val().hostUid !== uid) {
    status("Sala inexistente ou este navegador não é o anfitrião.");
    return;
  }
  if (!catalog.length) { status("songs.js não foi carregado antes do host-room.js."); return; }
  if (!snap.val().timeline) {
    const timeline = startingTimeline(catalog, 3);
    const usedSongIds = Object.fromEntries(timeline.map(song => [song.id, true]));
    await update(roomRef, { timeline, usedSongIds });
  }
  if (els.share) {
    const link = new URL("./lobby.html", location.href);
    link.searchParams.set("room", roomId);
    els.share.href = link.href;
    els.share.textContent = "Convidar jogadores";
  }
  status(`Sala: ${roomId}`);
  watchGuesses();
  onValue(roomRef, snapshot => {
    if (snapshot.exists()) renderRoom(snapshot.val());
    else status("Sala encerrada.");
  }, error => status(`Erro ao sincronizar: ${error.message}`));
}

async function startRound() {
  if (busy || !currentRoom) return;
  setBusy(true);
  try {
    const roomRef = ref(db, `rooms/${roomId}`);
    const snap = await get(roomRef);
    const room = snap.val();
    if (!room || !["waiting", "revealed"].includes(room.roundStatus)) throw new Error("A rodada anterior ainda está aberta.");
    const available = catalog.filter(song => !room.usedSongIds?.[song.id]);
    const song = pickRandom(available);
    if (!song) throw new Error("O catálogo terminou.");
    const round = (room.currentRound || 0) + 1;
    await set(ref(db, `roomSecrets/${roomId}/current`), { round, songId: song.id });
    await update(roomRef, {
      currentRound: round,
      status: "playing",
      roundStatus: "collecting",
      [`usedSongIds/${song.id}`]: true
    });
    if (els.audio && song.file) {
      els.audio.src = song.file;
      await els.audio.play().catch(() => {
        status("Rodada aberta. Inicie o áudio manualmente se estiver disponível.");
      });
    }
    status(`Rodada ${round} iniciada: aguardando palpites.`);
  } catch (error) {
    status(`Não foi possível iniciar: ${error.message}`);
  } finally { setBusy(false); }
}

async function revealResults() {
  if (busy || !currentRoom) return;
  setBusy(true);
  const statusRef = ref(db, `rooms/${roomId}/roundStatus`);
  let acquired = false;
  try {
    // Trava a coleta: novos palpites deixam de ser aceitos pelas regras.
    const lock = await runTransaction(statusRef, value => value === "collecting" ? "processing" : undefined, { applyLocally: false });
    if (!lock.committed) throw new Error("A rodada já foi encerrada.");
    acquired = true;
    const room = (await get(ref(db, `rooms/${roomId}`))).val();
    const secret = (await get(ref(db, `roomSecrets/${roomId}/current`))).val();
    if (!secret || secret.round !== room.currentRound) throw new Error("Música da rodada não localizada.");
    const song = catalog.find(s => s.id === secret.songId);
    if (!song) throw new Error("Música não encontrada no catálogo do host.");
    const guesses = (await get(ref(db, `roomGuesses/${roomId}`))).val() || {};
    const scores = {};
    const changes = {};
    for (const [uid, player] of Object.entries(room.players || {})) {
      const guess = guesses[uid]?.round === room.currentRound ? guesses[uid] : null;
      const evaluation = evaluateGuess(guess, song, room.timeline || []);
      const score = (player.score ?? 100) + evaluation.delta;
      scores[uid] = {
        name: player.name,
        guessName: guess?.songName ?? "",
        answered: evaluation.answered,
        titleCorrect: evaluation.titleCorrect,
        positionCorrect: evaluation.positionCorrect,
        delta: evaluation.delta,
        score
      };
      changes[`players/${uid}/score`] = score;
    }
    const { id, name, year } = song;
    const timeline = sortTimeline([...(room.timeline || []), { id, name, year }]);
    await update(ref(db, `rooms/${roomId}`), {
      ...changes,
      timeline,
      lastResult: { round: room.currentRound, song: { name, year, artist: song.artist }, scores },
      roundStatus: "revealed"
    });
    if (els.audio) els.audio.pause();
    status(`Resultados da rodada ${room.currentRound} revelados.`);
  } catch (error) {
    status(`Erro ao revelar: ${error.message}`);
    if (acquired) {
      const fresh = (await get(statusRef)).val();
      if (fresh === "processing") await set(statusRef, "collecting");
    }
  } finally { setBusy(false); }
}

els.start?.addEventListener("click", startRound);
els.reveal?.addEventListener("click", revealResults);
els.next?.addEventListener("click", startRound);
connectHost().catch(error => status(`Erro no host: ${error.message}`));
