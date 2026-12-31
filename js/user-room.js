import { db, auth } from "./firebase-config.js";
import { ref, get, onValue, set } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const roomId = new URLSearchParams(location.search).get("room");
const els = {
  status: document.getElementById("playerRoomStatus"),
  points: document.getElementById("points"),
  round: document.getElementById("rounds"),
  song: document.getElementById("song_name"),
  position: document.getElementById("guessPosition"),
  send: document.getElementById("sendGuess"),
  result: document.getElementById("playerResult")
};
let uid = null;
let room = null;
let myGuess = null;
let renderedRound = -1;
let timelineSignature = "";
let sending = false;

function status(message) {
  if (els.status) els.status.textContent = message;
  console.log(message);
}
function drawPositions(cards) {
  if (!els.position) return;
  const signature = JSON.stringify(cards.map(card => [card.id, card.year]));
  if (signature === timelineSignature) return;
  timelineSignature = signature;
  els.position.replaceChildren();
  const prompt = new Option("Escolha uma posição", "");
  els.position.add(prompt);
  for (let index = 0; index <= cards.length; index++) {
    let label;
    if (index === 0) label = `Antes de ${cards[0].year}`;
    else if (index === cards.length) label = `Depois de ${cards.at(-1).year}`;
    else label = `Entre ${cards[index - 1].year} e ${cards[index].year}`;
    els.position.add(new Option(label, String(index)));
  }
}
function draw() {
  if (!room || !uid) return;
  const me = room.players?.[uid];
  if (!me) { status("Jogador não cadastrado nesta sala."); return; }
  if (els.points) els.points.textContent = String(me.score ?? 100);
  if (els.round) els.round.textContent = String(room.currentRound || 0).padStart(2, "0");
  const cards = room.timeline || [];
  if (cards.length) drawPositions(cards);
  const sameRoundGuess = myGuess?.round === room.currentRound;
  const isOpen = room.roundStatus === "collecting" && room.currentRound > 0;
  if (els.send) els.send.disabled = !isOpen || sameRoundGuess || sending;
  if (els.song) els.song.disabled = !isOpen || sameRoundGuess;
  if (els.position) els.position.disabled = !isOpen || sameRoundGuess;
  if (els.result) {
    els.result.replaceChildren();
    const answer = room.lastResult;
    if (room.roundStatus === "revealed" && answer?.round === room.currentRound) {
      const mine = answer.scores?.[uid];
      els.result.textContent = mine
        ? `Resposta: ${answer.song.name} (${answer.song.year}). Você fez ${mine.delta >= 0 ? "+" : ""}${mine.delta} pontos.`
        : `Resposta: ${answer.song.name} (${answer.song.year}).`;
    }
  }
  if (room.roundStatus === "revealed") status("Resultados revelados! Aguardando próxima rodada.");
  else if (!isOpen) status("Aguardando o anfitrião iniciar a rodada.");
  else if (sameRoundGuess) status("Palpite enviado! Aguardando revelação.");
  else status("Rodada aberta: envie seu palpite.");
}

async function sendGuess() {
  if (sending || !room || !uid) return;
  const songName = els.song?.value.trim() ?? "";
  const chosen = els.position?.value ?? "";
  if (!songName || chosen === "") { status("Preencha o nome da música e escolha uma posição."); return; }
  sending = true;
  draw();
  try {
    const latest = (await get(ref(db, `rooms/${roomId}`))).val();
    if (!latest || latest.roundStatus !== "collecting") throw new Error("Os palpites já foram encerrados.");
    await set(ref(db, `roomGuesses/${roomId}/${uid}`), {
      round: latest.currentRound,
      songName,
      position: Number(chosen),
      submittedAt: Date.now()
    });
    status("Palpite enviado!");
  } catch (error) {
    status(`Não foi possível enviar: ${error.message}`);
  } finally { sending = false; draw(); }
}

async function connectPlayer() {
  if (!roomId) { status("Entre na sala pelo lobby primeiro."); return; }
  await auth.authStateReady();
  uid = auth.currentUser?.uid;
  if (!uid) { status("Sessão não encontrada. Volte ao lobby."); return; }
  const playerSnap = await get(ref(db, `rooms/${roomId}/players/${uid}`));
  if (!playerSnap.exists()) { status("Você não entrou nesta sala pelo lobby."); return; }
  onValue(ref(db, `roomGuesses/${roomId}/${uid}`), snap => {
    myGuess = snap.val();
    draw();
  }, err => status(`Erro no palpite: ${err.message}`));
  onValue(ref(db, `rooms/${roomId}`), snap => {
    if (!snap.exists()) { status("Sala encerrada."); return; }
    const next = snap.val();
    if (next.currentRound !== renderedRound) {
      renderedRound = next.currentRound;
      if (els.song) els.song.value = "";
      if (els.position) els.position.value = "";
    }
    room = next;
    draw();
  }, err => status(`Erro de sincronização: ${err.message}`));
}

els.send?.addEventListener("click", sendGuess);
connectPlayer().catch(error => status(`Erro no jogador: ${error.message}`));
