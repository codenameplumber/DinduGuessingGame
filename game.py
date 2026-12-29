"""The number guessing engine.

All the game rules live here. The web page never sees the secret number:
it only sends guesses and gets back "higher", "lower" or "correct".

Run this file on its own to play in the terminal:

    python game.py
"""

import random

# name: (lowest number, highest number, attempts allowed)
DIFFICULTIES = {
    "easy": (1, 50, 8),
    "medium": (1, 100, 7),
    "hard": (1, 500, 9),
}


class Game:
    """One round of the guessing game."""

    def __init__(self, difficulty="medium"):
        if difficulty not in DIFFICULTIES:
            difficulty = "medium"
        self.difficulty = difficulty
        self.low, self.high, self.max_attempts = DIFFICULTIES[difficulty]
        self.secret = random.randint(self.low, self.high)
        self.guesses = []
        self.status = "playing"  # playing, won or lost
        # The range the secret can still be in, narrowed after every guess.
        self.known_low = self.low
        self.known_high = self.high

    @property
    def attempts_left(self):
        return self.max_attempts - len(self.guesses)

    def guess(self, number):
        """Check a guess and return "higher", "lower" or "correct".

        "higher" means the secret number is higher than the guess.
        Raises ValueError if the guess is not allowed.
        """
        if self.status != "playing":
            raise ValueError("This round is over. Start a new game.")
        if isinstance(number, bool) or not isinstance(number, int):
            raise ValueError("Your guess must be a whole number.")
        if not self.low <= number <= self.high:
            raise ValueError(
                f"Pick a number from {self.low} to {self.high}."
            )
        if number in self.guesses:
            raise ValueError(f"You already tried {number}.")

        self.guesses.append(number)

        if number == self.secret:
            self.status = "won"
            self.known_low = self.known_high = number
            return "correct"

        if number < self.secret:
            hint = "higher"
            self.known_low = max(self.known_low, number + 1)
        else:
            hint = "lower"
            self.known_high = min(self.known_high, number - 1)

        if self.attempts_left == 0:
            self.status = "lost"
        return hint

    def state(self):
        """Everything the page is allowed to know about this round."""
        data = {
            "difficulty": self.difficulty,
            "low": self.low,
            "high": self.high,
            "known_low": self.known_low,
            "known_high": self.known_high,
            "max_attempts": self.max_attempts,
            "attempts_left": self.attempts_left,
            "guesses": self.guesses,
            "status": self.status,
        }
        # The secret is only revealed once the round is over.
        if self.status != "playing":
            data["secret"] = self.secret
        return data


def play_in_terminal():
    print("=== Number Guessing Game ===")
    choice = input("Difficulty (easy / medium / hard) [medium]: ").strip().lower()
    game = Game(choice or "medium")
    print(
        f"I am thinking of a number from {game.low} to {game.high}. "
        f"You have {game.max_attempts} attempts."
    )

    while game.status == "playing":
        raw = input(f"Guess ({game.attempts_left} left): ").strip()
        try:
            hint = game.guess(int(raw))
        except ValueError as error:
            message = str(error)
            if message.startswith("invalid literal"):
                message = "Your guess must be a whole number."
            print(message)
            continue

        if hint == "correct":
            print(f"Correct! You got it in {len(game.guesses)} guesses.")
        elif game.status == "lost":
            print(f"Out of attempts. The number was {game.secret}.")
        else:
            print(f"Go {hint}.")


if __name__ == "__main__":
    play_in_terminal()
