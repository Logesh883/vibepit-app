# Design record: the VibePit website

Made for version 2.0 of the app with Design Playbook V15.

- **Scope:** homepage, setup guide, release notes. **Level:** Flagship (homepage), Premium (the two text pages). **Motion:** Choreographed on the homepage.
- **For:** people who run several Claude Code sessions on a Mac. **Goal:** understand it in one screen, then download.
- **Brand:** the app's own. Colours from its Minimal look (`ui/look.css`), Geist, the chevron and the chequered flag of the logo. Dark and light.
- **Files:** `site.css` (tokens, bar, buttons, text pages), `index.html` (its own layout), `wall.js` (the story's room), `home.js` (board, looks), `theme.js` (theme, menu, right download).

## Rules
- Accent is for what you can press. Amber is only for "needs you", clay for working, green for ready.
- Pictures are the real app with made-up projects. The board says it's a model. The Teams conversation is from a test, shortened, and says so.
- Say what isn't there: no Windows download, voice removed, the macOS warning.

## The story: a real pit wall
Four screens and a phone stand in a room, and the page's own scrolling moves one camera past them.

| Part | Camera | What happens | Visitor learns |
|---|---|---|---|
| 1 | The whole wall | One lamp is amber | What it is, download |
| 2 | Up to that screen | Yes: the flag wipes the question into its result, the lamp turns green | Answer the one that needs you |
| 3 | Back, across to the next | Approve: the plan becomes the finished change | Nothing changes without you |
| 4 | On to the last | The changed lines | You can read all of it |
| 5 | Down to the phone | The same question, in your hand | It works away from the desk |
| 6 | Out to the wall | Lamps green, the finish line lit | Download |

- **Holds:** each part stands still for 75% of a screen of scrolling, then moves for one screen. Backwards works the same. The answers play by themselves halfway, or when pressed.
- **Never in the way:** native scrolling, ordinary page text, Download always in the bar.
- **Made of:** one WebGL2 shader, no library. Screens are real pictures of the app with made-up projects.
- **Falls back** to those pictures beside the text: reduced motion, no WebGL2, lost graphics, a very slow machine, windows under 480 px high, no JavaScript.
- **Ideas left out:** the logo in glass (says nothing about the app), a film (heavy, can't be answered), one message flying through cards (weaker than the name's own picture), a race track (a toy).

Below it, quiet: a board you can answer, the looks with a chevron wipe, Teams, the rest, setup, privacy, questions.

## Checks (29 December 2026, Chrome on Windows)
| Check | Result |
|---|---|
| 320, 390, 768, 1024, 1280, 1440 and 1920 px, three pages: no sideways scroll | Pass |
| Text contrast 4.5:1 (3:1 for large), three pages, both themes | Pass |
| Board by keyboard, focus kept, start over, fast clicks on the looks | Pass |
| Reduced motion, phone menu, internal links, picture texts, 44 px buttons | Pass |
| Story: scrolled through in 7 s on built-in AMD graphics at 1440 × 900 | Median 7 ms a frame, 95% under 14 ms |
| Story: fast back and forth, menu links, theme change and resize inside it | Pass |
| Story: reduced motion, lost graphics | Pass, pictures |
| Page errors | None |
| Safari, Firefox, a real phone (also how fast the story is there), a screen reader | Unverified |
| Load speed on a slow connection | Unverified |

## To know
- `demo.html`, `demo-app.html` and `trailer/` show version 1 and are no longer linked.
- Run it: `python -m http.server` in this folder.
