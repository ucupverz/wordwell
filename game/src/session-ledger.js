const VERSION = 1;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WORD_RE = /^[a-z]{2,6}$/;
const MAX_MOVES = 6;

function validDay(day) {
  if (typeof day !== 'string' || !DAY_RE.test(day)) return false;
  const date = new Date(`${day}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

function validResult(result) {
  return result && validDay(result.day) && typeof result.start === 'string' && WORD_RE.test(result.start)
    && typeof result.target === 'string' && WORD_RE.test(result.target) && typeof result.won === 'boolean'
    && Number.isInteger(result.moves) && result.moves >= 1 && result.moves <= MAX_MOVES
    && (result.route === undefined || (Array.isArray(result.route) && result.route.length >= 2 && result.route.length <= MAX_MOVES + 1 && result.route.every((word) => typeof word === 'string' && WORD_RE.test(word)) && result.route[0] === result.start && (!result.won || result.route.at(-1) === result.target)));
}

function validHistory(value) {
  return Boolean(value && value.version === VERSION && Array.isArray(value.days) && value.days.every((entry) => {
    if (!entry || !validDay(entry.day) || typeof entry.start !== 'string' || !WORD_RE.test(entry.start)
      || typeof entry.target !== 'string' || !WORD_RE.test(entry.target) || typeof entry.won !== 'boolean'
      || !Number.isInteger(entry.bestMoves) || entry.bestMoves < 1 || entry.bestMoves > MAX_MOVES
      || !Number.isInteger(entry.lastMoves) || entry.lastMoves < 1 || entry.lastMoves > MAX_MOVES
      || !Array.isArray(entry.attempts) || entry.attempts.length === 0) return false;
    return entry.attempts.every((attempt) => {
      if (!attempt || typeof attempt.won !== 'boolean' || !Number.isInteger(attempt.moves) || attempt.moves < 1 || attempt.moves > MAX_MOVES) return false;
      if (attempt.route === undefined) return true;
      return Array.isArray(attempt.route) && attempt.route.length >= 2 && attempt.route.length <= MAX_MOVES + 1
        && attempt.route.every((word) => typeof word === 'string' && WORD_RE.test(word))
        && attempt.route[0] === entry.start && (!attempt.won || attempt.route.at(-1) === entry.target);
    });
  }));
}

export function emptyHistory() {
  return { version: VERSION, days: [] };
}

export function parseHistory(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return validHistory(value) ? { version: VERSION, days: value.days.map((entry) => ({ ...entry, attempts: entry.attempts.map((attempt) => ({ ...attempt })) })) } : emptyHistory();
  } catch {
    return emptyHistory();
  }
}

export function recordResult(history, result) {
  if (!validResult(result)) throw new TypeError('Invalid daily result');
  const source = validHistory(history) ? history : emptyHistory();
  const index = source.days.findIndex((entry) => entry.day === result.day);
  const previous = index < 0 ? null : source.days[index];
  const attempt = { won: result.won, moves: result.moves, ...(result.route ? { route: [...result.route] } : {}) };
  const entry = {
    day: result.day, start: result.start, target: result.target,
    won: Boolean(previous?.won || result.won),
    bestMoves: previous ? Math.min(previous.bestMoves, result.moves) : result.moves,
    lastMoves: result.moves,
    attempts: [...(previous?.attempts ?? []), attempt],
  };
  const days = source.days.map((item, i) => i === index ? entry : { ...item, attempts: item.attempts.map((attempt) => ({ ...attempt })) });
  if (index < 0) days.push(entry);
  days.sort((a, b) => a.day.localeCompare(b.day));
  return { version: VERSION, days };
}

export function currentStreak(history, today = new Date().toISOString().slice(0, 10)) {
  if (!validDay(today)) return 0;
  const wins = new Set((validHistory(history) ? history.days : []).filter((entry) => entry.won).map((entry) => entry.day));
  const cursor = new Date(`${today}T00:00:00.000Z`);
  if (!wins.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let count = 0;
  while (wins.has(cursor.toISOString().slice(0, 10))) {
    count += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return count;
}

export function formatShareCard(result) {
  const day = validDay(result?.day) ? result.day : 'daily puzzle';
  const word = (value) => typeof value === 'string' && WORD_RE.test(value) ? value.toUpperCase() : 'WORD';
  const won = result?.won === true;
  const moves = Number.isInteger(result?.moves) && result.moves >= 1 && result.moves <= MAX_MOVES ? result.moves : 0;
  const route = won && Array.isArray(result?.route) && result.route.length >= 2 && result.route.every((item) => typeof item === 'string' && WORD_RE.test(item)) ? result.route.map(word).join(' → ') : won ? `${word(result?.start)} → ${word(result?.target)}` : `${word(result?.start)} → … → ${word(result?.target)}`;
  return `Wordwell · ${day}\n${won ? `Solved in ${moves} moves` : `Daily weave · ${moves} moves used`}\n${route}`;
}
