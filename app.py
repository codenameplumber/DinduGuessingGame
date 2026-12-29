"""Web server for the number guessing game.

Start the game with:

    python app.py

It needs nothing except Python 3.8 or newer: no packages to install.
The server shows the page from the "static" folder and answers the page's
guesses using the engine in game.py.
"""

import json
import sys
import threading
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from game import DIFFICULTIES, Game

HOST = "127.0.0.1"
PORT = 8000
STATIC = Path(__file__).resolve().parent / "static"
MAX_GAMES = 500  # old rounds are dropped past this, so memory stays small

FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
    "/script.js": ("script.js", "application/javascript; charset=utf-8"),
}

games = {}  # game id -> Game
games_lock = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path not in FILES:
            self.send_json(404, {"error": "Not found."})
            return
        name, content_type = FILES[path]
        body = (STATIC / name).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
            data = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(data, dict):
                raise ValueError
        except ValueError:
            self.send_json(400, {"error": "Bad request."})
            return

        if self.path == "/api/new":
            self.new_game(data)
        elif self.path == "/api/guess":
            self.make_guess(data)
        else:
            self.send_json(404, {"error": "Not found."})

    def new_game(self, data):
        game = Game(str(data.get("difficulty", "medium")))
        game_id = uuid.uuid4().hex
        with games_lock:
            while len(games) >= MAX_GAMES:
                games.pop(next(iter(games)))
            games[game_id] = game
        self.send_json(200, {"game_id": game_id, **game.state()})

    def make_guess(self, data):
        with games_lock:
            game = games.get(data.get("game_id"))
            if game is None:
                self.send_json(404, {"error": "Game not found. Start a new one."})
                return
            try:
                hint = game.guess(data.get("guess"))
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
                return
            state = game.state()
        self.send_json(200, {"hint": hint, **state})

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass  # keep the terminal quiet


def main():
    numbers = [arg for arg in sys.argv[1:] if arg.isdigit()]
    port = int(numbers[0]) if numbers else PORT
    server = None
    for candidate in range(port, port + 20):
        try:
            server = ThreadingHTTPServer((HOST, candidate), Handler)
            break
        except OSError:
            continue
    if server is None:
        sys.exit(f"Could not find a free port near {port}.")

    url = f"http://{HOST}:{server.server_address[1]}"
    print("Number Guessing Game is running.")
    print(f"Open {url} in your browser.")
    print("Levels: " + ", ".join(DIFFICULTIES))
    print("Press Ctrl+C to stop.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.5, webbrowser.open, args=(url,)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nThanks for playing.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
