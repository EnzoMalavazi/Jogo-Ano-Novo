import { db, auth } from "./firebase-config.js";

import {
    ref,
    push,
    set,
    get
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";



const createButton = document.getElementById("createRoom");
const joinButton = document.getElementById("joinRoom");
const nameInput = document.getElementById("playerName");
const roomInput = document.getElementById("roomCodeInput");
const statusElement = document.getElementById("lobbyStatus");

const roomFromLink = new URLSearchParams(window.location.search).get("room");
if (roomFromLink && roomInput) roomInput.value = roomFromLink;

function showStatus(message) {
  if (statusElement) statusElement.textContent = message;
  console.log(message);
}

async function ensureSignedIn() {
  await auth.authStateReady();
  return auth.currentUser ?? (await signInAnonymously(auth)).user;
}

async function createRoom() {
  if (!createButton) return;
  createButton.disabled = true;
  showStatus("Criando sala...");

  try {
    const user = await ensureSignedIn();
    const newRoomRef = push(ref(db, "rooms"));
    const roomId = newRoomRef.key;
    if (!roomId) throw new Error("Não foi possível gerar o ID da sala.");

    await set(newRoomRef, {
      hostUid: user.uid,
      status: "waiting",
      currentRound: 0,
      roundStatus: "waiting",
      createdAt: Date.now()
    });

    // O anfitrião controla a TV; no celular, entra como jogador normalmente.
    window.location.assign(`./host.html?room=${encodeURIComponent(roomId)}`);
  } catch (error) {
    console.error("Erro ao criar sala:", error);
    showStatus(`Erro ao criar sala: ${error.message}`);
    createButton.disabled = false;
  }
}

async function joinRoom() {
  if (!joinButton) return;
  const playerName = nameInput?.value.trim() ?? "";
  const roomId = roomInput?.value.trim() ?? "";

  if (!playerName || !roomId) {
    showStatus("Informe seu nome e o código da sala.");
    return;
  }
  if (playerName.length > 24) {
    showStatus("Seu nome deve ter no máximo 24 caracteres.");
    return;
  }

  joinButton.disabled = true;
  showStatus("Entrando na sala...");

  try {
    const user = await ensureSignedIn();
    const snapshot = await get(ref(db, `rooms/${roomId}`));
    if (!snapshot.exists()) throw new Error("Sala não encontrada.");
    if (snapshot.val().status !== "waiting") {
      throw new Error("Esta sala não está aceitando novos jogadores.");
    }

    const playerRef = ref(db, `rooms/${roomId}/players/${user.uid}`);
    const existingPlayer = await get(playerRef);
    if (!existingPlayer.exists()) {
      await set(playerRef, {
        name: playerName,
        score: 100,
        joinedAt: Date.now()
      });
    }

    window.location.assign(`./user.html?room=${encodeURIComponent(roomId)}`);
  } catch (error) {
    console.error("Erro ao entrar na sala:", error);
    showStatus(`Erro ao entrar: ${error.message}`);
    joinButton.disabled = false;
  }
}

createButton?.addEventListener("click", createRoom);
joinButton?.addEventListener("click", joinRoom);
