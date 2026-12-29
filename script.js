// This file only draws the page and talks to the Python server.
// The secret number and all the rules are in game.py.

const $ = (id) => document.getElementById(id);

const gameEl = $("game");
const form = $("form");
const input = $("guess");
const errorEl = $("error");
const levelButtons = document.querySelectorAll(".level");

let gameId = null;
let level = localStorage.getItem("level") || "medium";
let busy = false;

// ---------- two ways to reach the Python engine ----------
//
// 1. "server":  python app.py is running, so guesses go to it.
// 2. "browser": the page is on GitHub Pages (no server), so the very same
//               game.py is loaded and run inside the browser with Pyodide.

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
let mode = null; // "server" or "browser"
let python = null;

const BRIDGE = `
import json
from game import Game

_game = None

def new_game(difficulty):
    global _game
    _game = Game(difficulty)
    return json.dumps({"game_id": "browser", **_game.state()})

def make_guess(number):
    try:
        hint = _game.guess(number)
    except ValueError as error:
        return json.dumps({"error": str(error)})
    return json.dumps({"hint": hint, **_game.state()})
`;

async function serverCall(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const type = response.headers.get("Content-Type") || "";
  if (!type.includes("application/json")) throw new TypeError("No game server here.");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = () => reject(new Error("Could not load Python."));
    document.head.appendChild(tag);
  });
}

async function startBrowserPython() {
  $("brief").textContent = "Starting Python in your browser…";
  await loadScript(PYODIDE + "pyodide.js");
  python = await loadPyodide({ indexURL: PYODIDE });
  const source = await fetch("game.py");
  if (!source.ok) throw new Error("Could not load game.py.");
  python.FS.writeFile("game.py", await source.text());
  python.runPython(BRIDGE);
}

function browserCall(path, body) {
  const text = path === "api/new"
    ? python.globals.get("new_game")(body.difficulty)
    : python.globals.get("make_guess")(body.guess);
  const data = JSON.parse(text);
  if (data.error) throw new Error(data.error);
  return data;
}

async function post(path, body) {
  if (mode === null) {
    try {
      const data = await serverCall(path, body);
      mode = "server";
      return data;
    } catch (error) {
      // A TypeError means there is no server (network error or a static host).
      if (!(error instanceof TypeError)) throw error;
      await startBrowserPython();
      mode = "browser";
    }
  }
  return mode === "server" ? serverCall(path, body) : browserCall(path, body);
}

async function newGame() {
  errorEl.textContent = "";
  try {
    const state = await post("api/new", { difficulty: level });
    gameId = state.game_id;
    $("brief").textContent =
      `I'm thinking of a number from ${state.low} to ${state.high}. ` +
      `You have ${state.max_attempts} attempts.`;
    input.min = state.low;
    input.max = state.high;
    input.value = "";
    $("track").querySelectorAll(".tick").forEach((tick) => tick.remove());
    setHint("?", "Make a guess", "\u00a0", "pop");
    render(state, null);
    input.focus();
  } catch (error) {
    $("brief").textContent =
      "Python could not start. Check your internet connection and reload.";
  }
}

function setHint(arrow, word, note, animation) {
  const arrowEl = $("hintArrow");
  arrowEl.textContent = arrow;
  $("hintWord").textContent = word;
  $("hintNote").textContent = note;
  arrowEl.classList.remove("pop", "up", "down");
  void arrowEl.offsetWidth; // restart the animation
  arrowEl.classList.add(animation);
}

function render(state, hint) {
  gameEl.dataset.status = state.status;
  document.body.className = state.status === "playing" ? "" : state.status;

  levelButtons.forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.level === state.difficulty);
  });

  // The yellow bar shows where the number can still be.
  const span = state.high - state.low + 1;
  const windowEl = $("window");
  windowEl.style.left = `${((state.known_low - state.low) / span) * 100}%`;
  windowEl.style.width =
    `${((state.known_high - state.known_low + 1) / span) * 100}%`;
  $("knownLow").textContent = state.known_low;
  $("knownHigh").textContent = state.known_high;

  // One dot per attempt.
  const dots = $("dots");
  dots.innerHTML = "";
  for (let i = 0; i < state.max_attempts; i++) {
    const dot = document.createElement("span");
    dot.className = i < state.attempts_left ? "dot" : "dot used";
    dots.appendChild(dot);
  }

  renderChips(state);
  showBest(state.difficulty);

  if (hint === null) return;
  const last = state.guesses[state.guesses.length - 1];

  if (state.status === "won") {
    const count = state.guesses.length;
    setHint("✓", "You got it!", `${state.secret} in ${count} ${count === 1 ? "guess" : "guesses"}.`, "pop");
    saveBest(state.difficulty, count);
    confetti();
  } else if (state.status === "lost") {
    setHint("✕", "Out of attempts", `The number was ${state.secret}.`, "pop");
  } else if (hint === "higher") {
    setHint("↑", "Go higher", `It's bigger than ${last}.`, "up");
  } else {
    setHint("↓", "Go lower", `It's smaller than ${last}.`, "down");
  }
}

function renderChips(state) {
  const chips = $("chips");
  chips.innerHTML = "";
  if (state.guesses.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Nothing yet.";
    chips.appendChild(empty);
    return;
  }
  const won = state.status === "won";
  state.guesses.forEach((guess, index) => {
    const isHit = won && index === state.guesses.length - 1;
    const chip = document.createElement("li");
    chip.className = isHit ? "chip hit" : "chip";
    // Only the newest chip should animate in.
    if (index < state.guesses.length - 1) chip.style.animation = "none";
    let mark = "✓";
    if (!isHit) mark = guess < state.known_low ? "↑" : "↓";
    chip.textContent = `${guess} ${mark}`;
    chips.appendChild(chip);
  });
}

function addTick(state, guess) {
  const tick = document.createElement("span");
  tick.className = "tick";
  const span = state.high - state.low + 1;
  tick.style.left = `${((guess - state.low + 0.5) / span) * 100}%`;
  $("track").appendChild(tick);
}

function showBest(difficulty) {
  const best = localStorage.getItem(`best-${difficulty}`);
  $("best").textContent = best ? `${best} ${best === "1" ? "guess" : "guesses"}` : "–";
}

function saveBest(difficulty, count) {
  const best = Number(localStorage.getItem(`best-${difficulty}`));
  if (!best || count < best) {
    localStorage.setItem(`best-${difficulty}`, count);
    showBest(difficulty);
  }
}

function showError(message) {
  errorEl.textContent = message;
  form.classList.remove("shake");
  void form.offsetWidth;
  form.classList.add("shake");
}

function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colours = ["#1b2cf5", "#0a0f4d", "#ffffff", "#ff5a4f"];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDuration = `${1.6 + Math.random() * 1.6}s`;
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    document.body.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !gameId) return;
  const guess = Number(input.value);
  if (input.value.trim() === "" || !Number.isInteger(guess)) {
    showError("Type a whole number.");
    return;
  }

  busy = true;
  errorEl.textContent = "";
  try {
    const state = await post("api/guess", { game_id: gameId, guess });
    if (state.hint !== "correct") addTick(state, guess);
    render(state, state.hint);
    input.value = "";
    if (state.status === "playing") input.focus();
    else $("again").focus();
  } catch (error) {
    showError(error.message);
    input.select();
  } finally {
    busy = false;
  }
});

levelButtons.forEach((button) => {
  button.addEventListener("click", () => {
    level = button.dataset.level;
    localStorage.setItem("level", level);
    newGame();
  });
});

$("again").addEventListener("click", newGame);

newGame();
