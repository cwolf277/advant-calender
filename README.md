# Moodle’s Advent 🎄

A digital advent calendar game. A new door opens each day from December 1st.
Players pick a character, play a little activity behind each door, collect
points and compete on the leaderboard.

## How it works

- **Website:** plain HTML, CSS and JavaScript (no build step), hosted on GitHub Pages.
- **Database:** Supabase (in the `advent` schema of the nine-hours project).
  The website only talks to it through the `advent_*` functions, which check
  that doors are unlocked and work out points, so nobody can cheat by editing the page.
- **Players** don't make accounts. Each phone remembers its player. The
  "Save my link" button gives a personal link to keep playing on another device.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css` | The page and its look |
| `js/days.js` | What happens behind each door (titles, choices, animations) |
| `js/house.js` | The advent house drawing: one house per week, windows and front door are the doors |
| `js/app.js` | Home page, leaderboard, page switching |
| `js/art.js` | Artwork names and placeholders |
| `art/` | Molly's drawings go here (see [ART-CHECKLIST.md](ART-CHECKLIST.md)) |

## Week 1

| Day | Activity | Points |
|---|---|---|
| 1 | Choose your character (frog, bunny, dog, reindeer) and enter your name | 10 |
| 2 | Choose an accessory (santa hat, red scarf, beard, glasses) | 10 |
| 3 | Bakery treat (reindeer droppings = +5 bonus) | 10 |
| 4 | Movie night (The Gramch = Gram on TV, +5 bonus) | 10 |
| 5 | Hot chocolate topping… oops, you spilt it | 10 |
| 6 | Chop down a tree (4 taps) | 10 |
| 7 | Holiday photo contest, sponsored by Afterglow | 10 + 5 per vote |

## Testing

Add `?test=<test key>` to the address to open every door. Test players are kept
separate and never show up in the real game. Click "Exit test mode" to leave.
The test key is stored in the database (`advent.config`), not in this repo.

## Settings

Start date and timezone live in the database table `advent.config`
(`start_date` = 2026-12-01, `timezone` = America/Toronto).
