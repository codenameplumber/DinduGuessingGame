# Guess the Number

A number guessing game. The page is HTML, CSS and a little JavaScript, and
**Python is the engine**: `game.py` picks the secret number, checks every guess
and keeps the rules.

## Play online (no install)

The game runs straight from GitHub Pages. The page downloads Python into the
browser ([Pyodide](https://pyodide.org)) and runs the same `game.py` there, so
the player needs nothing installed, only an internet connection.

To switch the link on for this repository:

1. On GitHub, open **Settings**, then **Pages**.
2. Under **Branch**, pick `main` and the `/ (root)` folder, then **Save**.
3. After a minute the game is live at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

Send that link to anyone. The first load takes a few seconds while Python starts.

## Play on your own computer

You need [Python 3.8 or newer](https://www.python.org/downloads/). Nothing else to install.

```
python app.py
```

On Mac or Linux, use `python3 app.py`. Your browser opens the game at
`http://127.0.0.1:8000`. Here Python runs as a small server, so the secret
number never reaches the browser until the round is over, and it works offline.
Press `Ctrl+C` in the terminal to stop.

Prefer the terminal? Run `python game.py` to play without the browser.

## The rules

Python thinks of a number. You guess, and it tells you to go higher or lower.

| Level  | Range    | Attempts |
| ------ | -------- | -------- |
| Easy   | 1 to 50  | 8        |
| Medium | 1 to 100 | 7        |
| Hard   | 1 to 500 | 9        |

The yellow bar shows where the number can still be, and it shrinks after every guess.
Your best score for each level is saved in your browser.

## What is in here

| File         | What it does                                                   |
| ------------ | -------------------------------------------------------------- |
| `game.py`    | The engine: secret number, checking guesses, win and lose      |
| `app.py`     | A small web server for playing on your own computer            |
| `index.html` | The page                                                       |
| `style.css`  | The design                                                     |
| `script.js`  | Sends guesses to Python (server or in-browser) and draws the answers |
