# Design record: the VibePit website

Made for version 2.0 of the app with Design Playbook V15.

- **Scope:** homepage, setup guide, release notes. **Level:** Premium. **Motion:** Selective.
- **For:** people who run several Claude Code sessions on a Mac. **Goal:** understand it in one screen, then download.
- **Brand:** the app's own. Colours from its Minimal look (`ui/look.css`), Geist, the chevron and the chequered flag of the logo. Dark and light.
- **Files:** `site.css` (tokens, bar, buttons, text pages), `index.html` (its own layout), `home.js` (board, looks), `theme.js` (theme, menu, right download).

## Rules
- Accent is for what you can press. Amber is only for "needs you", clay for working, green for ready.
- Pictures are the real app with made-up projects. The board says it's a model. The Teams conversation is from a test, shortened, and says so.
- Say what isn't there: no Windows download, voice removed, the macOS warning.

## Moments
1. **The board** (first view): answer the Claude that needs you; the rows change places and the flag crosses a finished one. It starts only when you press.
2. **The looks:** a chevron wipes the app from one look to the next.
Left out: scroll-driven scenes, a film that plays by itself, 3D. They'd delay the download and show nothing about the app.
Reduced motion: same content and order, no movement.

## Checks (29 December 2026, Chrome on Windows)
| Check | Result |
|---|---|
| 320, 390, 768, 1024, 1280, 1440 and 1920 px, three pages: no sideways scroll | Pass |
| Text contrast 4.5:1 (3:1 for large), three pages, both themes | Pass |
| Board by keyboard, focus kept, start over, fast clicks on the looks | Pass |
| Reduced motion, phone menu, internal links, picture texts, 44 px buttons | Pass |
| Page errors | None |
| Safari, Firefox, a real phone, a screen reader | Unverified |
| Load speed on a slow connection | Unverified |

## To know
- `demo.html`, `demo-app.html` and `trailer/` show version 1 and are no longer linked.
- Run it: `python -m http.server` in this folder.
