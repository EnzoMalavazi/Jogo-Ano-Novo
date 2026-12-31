// Regras puras do jogo; não dependem do Firebase nem do DOM.
export function sortTimeline(cards) {
  return [...cards].sort((a, b) => a.year - b.year || a.id - b.id);
}

export function normalizeTitle(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// Índices: 0=antes da primeira; 1=entre primeira/segunda; N=após última.
// Datas iguais permitem mais de uma posição correta.
export function isPositionCorrect(year, position, cards) {
  if (!Number.isInteger(position) || position < 0 || position > cards.length) {
    return false;
  }
  const before = cards[position - 1];
  const after = cards[position];
  return (!before || before.year <= year) && (!after || year <= after.year);
}

export function evaluateGuess(guess, song, timeline) {
  const answered = Boolean(guess);
  const titleCorrect = answered && normalizeTitle(guess.songName) === normalizeTitle(song.name);
  const positionCorrect = answered && isPositionCorrect(song.year, guess.position, timeline);
  return {
    answered,
    titleCorrect,
    positionCorrect,
    delta: (titleCorrect ? 5 : -2) + (positionCorrect ? 10 : -5)
  };
}

export function pickRandom(items) {
  if (!items.length) return null;
  return items[Math.floor(Math.random() * items.length)];
}

export function startingTimeline(songs, count = 3) {
  if (songs.length < count) throw new Error("Catálogo com poucas músicas.");
  const pool = [...songs];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return sortTimeline(pool.slice(0, count).map(({ id, name, year }) => ({ id, name, year })));
}
