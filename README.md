# Guess the Number

A number guessing game. The page is HTML, CSS and a little JavaScript, and
**Python is the engine**: it picks the secret number, checks every guess and
keeps the rules. The secret never reaches the browser until the round is over.

## How to play

You need [Python 3.8 or newer](https://www.python.org/downloads/). Nothing else to install.

1. Download this project (green **Code** button, then **Download ZIP**, and unzip it), or clone it.
2. Open a terminal in the project folder.
3. Run:

   ```
   python app.py
   ```

   On Mac or Linux, use `python3 app.py`.

4. Your browser opens the game at `http://127.0.0.1:8000`. Press `Ctrl+C` in the terminal to stop.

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

| File                | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `game.py`           | The engine: secret number, checking guesses, win and lose |
| `app.py`            | A small web server that links the page to the engine      |
| `static/index.html` | The page                                                  |
| `static/style.css`  | The design                                                |
| `static/script.js`  | Sends guesses to Python and draws the answers             |
