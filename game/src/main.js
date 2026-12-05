import { PUZZLES, COMMON_WORDS, getDailyPuzzle, isLegalMove, describeMove, getPuzzleResultText } from "./word-engine.js";
import { emptyHistory, parseHistory, recordResult, currentStreak, formatShareCard } from "./session-ledger.js";

const $ = (selector) => document.querySelector(selector);
const views = ["home", "how", "play", "result", "trail"];
const input = $("#guess-input");
const chain = $("#chain-list");
const feedback = $("#feedback");
const toast = $("#toast");
let puzzleIndex = 0;
let activePuzzle = PUZZLES[0];
let words = [];
let finished = false;
let paused = false;
let soundOn = false;
let toastTimer;
const HISTORY_KEY = "wordwell.session-ledger.v1";
let lastResult = null;
let resultRecorded = false;

function readHistory() {
  try { return parseHistory(window.localStorage.getItem(HISTORY_KEY)); } catch { return emptyHistory(); }
}

function updateHomeRecord() {
  const history = readHistory();
  const stat = $("#home-record");
  if (stat) stat.textContent = `${currentStreak(history)}-day streak · ${history.days.reduce((sum, entry) => sum + entry.attempts.length, 0)} puzzles logged`;
}

function saveResult(won) {
  if (resultRecorded) return;
  resultRecorded = true;
  const result = { day: new Date().toISOString().slice(0, 10), start: activePuzzle.start, target: activePuzzle.target, won, moves: Math.max(1, words.length - 1), route: [...words] };
  lastResult = result;
  try {
    const history = recordResult(readHistory(), result);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch { /* Storage is optional; the round and share card still work. */ }
  updateHomeRecord();
}

function renderTrail() {
  const history = readHistory();
  const rows = history.days.flatMap((entry) => entry.attempts.map((attempt) => ({ day: entry.day, start: entry.start, target: entry.target, ...attempt }))).sort((a, b) => b.day.localeCompare(a.day));
  const list = $("#trail-list");
  list.replaceChildren();
  $("#trail-summary").textContent = `${currentStreak(history)}-day streak · ${rows.length} puzzles logged`;
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "trail-empty";
    empty.textContent = "No journeys yet. Your first route will appear here.";
    list.append(empty);
    return;
  }
  for (const row of rows) {
    const item = document.createElement("article");
    item.className = "trail-entry";
    const date = document.createElement("time");
    date.dateTime = row.day;
    date.textContent = row.day;
    const route = document.createElement("p");
    route.textContent = row.route?.length ? row.route.join(" → ") : `${row.start} → ${row.target}`;
    const outcome = document.createElement("span");
    outcome.textContent = `${row.won ? "Win" : "Loss"} · ${row.moves} moves`;
    item.append(date, route, outcome);
    list.append(item);
  }
}

function openTrail() { renderTrail(); showView("trail"); }

async function shareResult() {
  if (!lastResult) return;
  const text = formatShareCard(lastResult);
  const fallback = $("#share-fallback");
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      fallback.hidden = true;
      $("#share-fallback-label").hidden = true;
      showToast("Result copied to clipboard.");
      return;
    }
  } catch { /* Continue to the selectable fallback. */ }
  fallback.value = text;
  fallback.hidden = false;
  $("#share-fallback-label").hidden = false;
  fallback.focus();
  fallback.select();
  showToast("Clipboard unavailable. Share text is selected below.");
}

function showView(name) {
  for (const id of views) $("#" + id).classList.toggle("active", id === name);
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "play") input.focus({ preventScroll: true });
}

function updatePauseState() {
  const pauseButton = $("#pause-button");
  pauseButton.textContent = paused ? "Resume" : "Pause";
  pauseButton.setAttribute("aria-pressed", String(paused));
  input.disabled = paused || finished;
  $("#submit-button").disabled = paused || finished;
  $("#pause-overlay").hidden = !paused;
}

function togglePause() {
  if (!$("#play").classList.contains("active") || finished) return;
  paused = !paused;
  updatePauseState();
  if (paused) {
    showFeedback("Paused. Your chain is saved; resume when you’re ready.");
    $("#resume-button").focus();
  } else {
    showFeedback("Back to the weave. Your next move is ready.");
    input.focus({ preventScroll: true });
  }
}

function choosePuzzle() {
  activePuzzle = getDailyPuzzle();
  puzzleIndex = activePuzzle.index;
}

function changedSlot(from, to) {
  return describeMove(from, to).index;
}

function slotNumber(index) {
  return String(index + 1).padStart(2, "0");
}

function slotHistory(path) {
  return path.slice(1).map((word, index) => ({
    word,
    from: path[index],
    slot: changedSlot(path[index], word),
  }));
}

function updateWeaveStatus() {
  const previous = words.length > 1 ? changedSlot(words.at(-2), words.at(-1)) : -1;
  const status = $("#weave-status");
  const rule = $("#weave-rule");
  rule.textContent = `${activePuzzle.start.length} LETTERS · MOVE A NEW SLOT EACH TURN`;
  status.textContent = previous < 0
    ? "First move: choose any letter slot. Next move must shift to another."
    : `Last move pulled slot ${slotNumber(previous)}. Next, pull a different slot.`;
  status.dataset.lastSlot = previous < 0 ? "none" : slotNumber(previous);
}

function startRound() {
  choosePuzzle();
  words = [activePuzzle.start];
  finished = false;
  resultRecorded = false;
  paused = false;
  $("#start-word").textContent = activePuzzle.start;
  $("#target-word").textContent = activePuzzle.target;
  $("#day-tag").textContent = `DAILY ${String(puzzleIndex + 1).padStart(2, "0")}`;
  $("#game-title").innerHTML = `Weave a path in <em>${activePuzzle.par} moves.</em>`;
  $("#move-counter").textContent = `0 / ${activePuzzle.par} MOVES`;
  $("#hint-copy").hidden = true;
  $("#hint-button").innerHTML = `Need a nudge? <span>+</span>`;
  input.value = "";
  input.maxLength = activePuzzle.start.length;
  input.placeholder = `type a ${activePuzzle.start.length}-letter word`;
  updatePauseState();
  feedback.textContent = activePuzzle.opening;
  feedback.className = "feedback";
  updateWeaveStatus();
  renderChain();
  showView("play");
}

function renderChain() {
  chain.replaceChildren();
  const history = slotHistory(words);
  words.forEach((word, index) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "chain-word" + (index === words.length - 1 ? " current" : "");
    const slot = index === 0 ? "start" : `slot ${slotNumber(history[index - 1].slot)}`;
    row.setAttribute("aria-label", `Word ${index + 1}: ${word}, ${slot}. Click to inspect the weave.`);
    const step = document.createElement("span");
    step.className = "chain-step";
    step.textContent = String(index + 1).padStart(2, "0");
    const letters = document.createElement("span");
    letters.className = "chain-letters";
    word.split("").forEach((letter, letterIndex) => {
      const cell = document.createElement("span");
      cell.textContent = letter;
      if (index > 0 && letter !== words[index - 1][letterIndex]) cell.className = "changed";
      letters.append(cell);
    });
    const state = document.createElement("span");
    state.className = "chain-state";
    if (index === 0) state.textContent = "START";
    else if (index === words.length - 1 && finished) state.textContent = "ARRIVED";
    else state.textContent = `SLOT ${slotNumber(history[index - 1].slot)}`;
    row.append(step, letters, state);
    row.addEventListener("click", () => inspectWord(index));
    chain.append(row);
  });
  const room = Math.max(0, activePuzzle.par + 1 - words.length);
  for (let i = 0; i < Math.min(room, 3); i++) {
    const ghost = document.createElement("div");
    ghost.className = "chain-word ghost";
    ghost.innerHTML = `<span class="chain-step">${String(words.length + i + 1).padStart(2, "0")}</span><span class="ghost-line"></span><span class="chain-state">SLOT ·</span>`;
    chain.append(ghost);
  }
  $("#move-counter").textContent = `${words.length - 1} / ${activePuzzle.par} MOVES`;
  updateWeaveStatus();
  chain.scrollTop = chain.scrollHeight;
}


function showFeedback(message, kind = "") {
  feedback.textContent = message;
  feedback.className = `feedback ${kind}`;
  if (kind === "good") playTone(640, 0.06);
  if (kind === "bad") playTone(190, 0.1);
}

function submitGuess(event) {
  event.preventDefault();
  if (finished || paused) return;
  const guess = input.value.trim().toLowerCase();
  if (!guess) return showFeedback("Type a word first; the chain is listening.");
  if (!/^[a-z]+$/.test(guess)) return showFeedback("Use letters only. The word can do the rest.", "bad");
  if (guess.length !== words[0].length) return showFeedback(`Keep it to ${words[0].length} letters so the path can hold together.`, "bad");
  if (guess === words.at(-1)) return showFeedback("That word is already here. Try a different one.", "bad");
  const changed = [...guess].reduce((count, char, index) => count + (char !== words.at(-1)[index]), 0);
  if (changed !== 1) return showFeedback(`That changes ${changed} letters. Move just one, and keep the others still.`, "bad");
  if (!activePuzzle.words.includes(guess) && !COMMON_WORDS.has(guess)) return showFeedback("That one isn’t in this little dictionary. Try a familiar word.", "bad");
  if (words.length > 1 && changedSlot(words.at(-1), guess) === changedSlot(words.at(-2), words.at(-1))) {
    const slot = slotNumber(changedSlot(words.at(-1), guess));
    return showFeedback(`Slot ${slot} was your last thread. Shift to another letter position.`, "bad");
  }
  if (!isLegalMove(words.at(-1), guess, activePuzzle, words)) {
    if (words.includes(guess)) return showFeedback("You’ve already visited that word. Find a new turn.", "bad");
    return showFeedback("That move doesn't fit this chain. Try another real word.", "bad");
  }
  if (words.length - 1 >= activePuzzle.par) return showFeedback("The walk is full. Start over for another route.", "bad");

  words.push(guess);
  input.value = "";
  playTone(420 + words.length * 38, 0.08);
  if (guess === activePuzzle.target) {
    finished = true;
    saveResult(true);
    renderChain();
    showResult();
    return;
  }
  if (words.length - 1 === activePuzzle.par) {
    saveResult(false);
    renderChain();
    showFeedback("All moves used. One letter at a time—start another walk to try again.", "bad");
    finished = true;
    return;
  }
  renderChain();
  showFeedback(`${guess} is in. One letter moved; the rest stayed.`, "good");
}

function inspectWord(index) {
  const current = words[index];
  if (index === 0) return showFeedback(`${current} starts the weave; choose any letter position first.`);
  const before = words[index - 1];
  const position = changedSlot(before, current);
  const prior = index > 1 ? changedSlot(words[index - 2], before) : -1;
  const slot = String(position + 1);
  const last = prior < 0 ? "none" : String(prior + 1);
  const mark = prior === position ? "REPEAT" : "FRESH";
  const oldLetter = before[position];
  const newLetter = current[position];
  showFeedback(`${before} to ${current}: slot ${slot}, ${oldLetter} to ${newLetter}; last slot ${last}. ${mark}.`);
}

function showResult() {
  const count = words.length - 1;
  const usedSlots = slotHistory(words).map(({ slot }) => slotNumber(slot));
  const neat = new Set(usedSlots).size === usedSlots.length;
  $("#result-stamp").firstChild.textContent = neat ? "CLEAN WEAVE " : "A PATH FOUND ";
  $("#result-copy").textContent = `${getPuzzleResultText(words, activePuzzle)}${neat ? ` Your path switched slots: ${usedSlots.join(" → ")}.` : ""}`;
  const resultChain = $("#result-chain");
  resultChain.replaceChildren();
  words.forEach((word, i) => {
    if (i) {
      const arrow = document.createElement("span");
      arrow.className = "result-arrow";
      arrow.textContent = "→";
      resultChain.append(arrow);
    }
    const item = document.createElement("span");
    item.className = "result-word";
    item.textContent = word;
    resultChain.append(item);
  });
  showView("result");
}

function revealHint() {
  const box = $("#hint-copy");
  box.textContent = activePuzzle.hint;
  box.hidden = !box.hidden;
  $("#hint-button").innerHTML = box.hidden ? `Need a nudge? <span>+</span>` : `Hide the nudge <span>−</span>`;
  if (!box.hidden) playTone(520, 0.09);
}

let audioContext;
function playTone(frequency, duration) {
  if (!soundOn) return;
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch { /* Audio is optional; the word path is not. */ }
}

$("#play-button").addEventListener("click", startRound);
$("#how-play").addEventListener("click", startRound);
$("#how-button").addEventListener("click", () => showView("how"));
$("#footer-how").addEventListener("click", () => showView("how"));
$("#trail-button").addEventListener("click", openTrail);
$("#trail-back").addEventListener("click", () => showView("home"));
$("#clear-history").addEventListener("click", () => {
  if (!window.confirm("Clear all saved journey history? This cannot be undone.")) return;
  try { window.localStorage.removeItem(HISTORY_KEY); } catch { /* Continue with an empty in-memory journal. */ }
  lastResult = null;
  updateHomeRecord();
  renderTrail();
});
$("#home-button").addEventListener("click", () => showView("home"));
$("#again-button").addEventListener("click", startRound);
$("#restart-button").addEventListener("click", startRound);
$("#share-button").addEventListener("click", shareResult);
$("#hint-button").addEventListener("click", revealHint);
$("#pause-button").addEventListener("click", togglePause);
$("#resume-button").addEventListener("click", togglePause);
$("#guess-form").addEventListener("submit", submitGuess);
$("#sound-toggle").addEventListener("click", (event) => {
  soundOn = !soundOn;
  event.currentTarget.setAttribute("aria-pressed", String(soundOn));
  event.currentTarget.classList.toggle("on", soundOn);
  event.currentTarget.setAttribute("aria-label", soundOn ? "Mute sound" : "Toggle sound");
  playTone(560, 0.1);
  showToast(soundOn ? "Sound on. Only the letters make noise." : "Sound off. The words are still doing fine.");
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("#play").classList.contains("active") && !event.repeat) {
    event.preventDefault();
    togglePause();
  } else if (event.key === "Escape" && $("#how").classList.contains("active")) showView("home");
  else if (event.key === "Backspace" && document.activeElement !== input && $("#play").classList.contains("active") && !paused) {
    event.preventDefault();
    input.focus();
  }
});
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}


startRound();
updatePauseState();
updateHomeRecord();
showView("home");
