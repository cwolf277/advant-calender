# Moodle’s Advent 🎄

Molly’s digital advent calendar game. A new door opens each day from December 1st.
Players meet their character, play the scene behind each door, collect points and
compete on a shared leaderboard.

## How it works

- **`index.html`** is Molly’s game: all the scenes, story and interactions.
- **`art/`** holds her drawings (characters, bakery, posters, house, ornaments…).
  To update a drawing, replace the file with one of the same name.
- **`js/online.js`** + **`online.css`** add the group features on top of the game:
  - doors unlock by the server’s date (Toronto time), so nobody can peek early
  - points are recorded online for the shared **leaderboard**
  - progress is saved online; **Save my link** lets someone continue on another device
  - **The Puzzle Shed:** a little shed beside the house holds the daily bonus puzzles:
  - **Daily trivia:** a new Christmas question each day, +5 points if correct. Questions,
    answers and fun facts live in the database table `advent.trivia` (answers are never sent
    to the page until someone has answered).
  - **Guess the emoji:** a daily emoji clue for a Christmas movie or song, 3 tries,
    +5 points if solved. Puzzles and accepted answers live in `advent.emoji` (`aliases`
    lists every spelling that counts).
- **Database:** Supabase (`advent` schema in the nine-hours project), reached only
  through the `advent_*` functions, which check dates and cap points.
- **Live at https://moodles-advent.vercel.app** (Vercel, deploys automatically from `main`).
  Backup copy on GitHub Pages: https://cwolf277.github.io/advant-calender/. No build step.

## Testing

Add `?test=<test key>` to the address to open every door. Test players are kept
separate and never appear in the real game. In test mode, tapping the title 5 times
toggles preview, and "Reset progress" starts over. The test key lives in the
database (`advent.config`), not in this repo.

## Settings

Start date and timezone are in the database table `advent.config`
(`start_date` = 2026-12-01, `timezone` = America/Toronto).
