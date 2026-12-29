# Quiet Pond

A tiny café in your toolbar. Your to-do is the order, Chungus the duck makes the drink, and distracting sites stay closed until you finish.

## Install
1. Unzip this folder somewhere it can stay, such as `~/Developer/quiet-pond`.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `quiet-pond` folder.
4. Click the puzzle piece in the toolbar and pin Quiet Pond.

To update, replace the files in the same folder so your journal is kept. After you change a file, click the reload arrow on the extension's card.

## How it works
- **Sessions** run on a stopwatch. It counts up until you click Finish.
- **Drinks** take 15 minutes of work each. The cup in the toolbar fills, a customer is served, and the next cup starts while the clock keeps going.
- **Breaks** last 15 minutes, fresh each time. Sites open again. If a break runs out, the session is logged and can't be resumed.
- **Forgot to finish?** You get a reminder every two hours, and a session left alone for three hours closes at the last minute it counted.
- **Journal** (the books on the shelf) keeps every session with its name, your caption and a receipt for each day. A day ends at 4 am.
- **Blind boxes:** a new customer stays a mystery until you finish and open their box.
- **Poke things:** Chungus, the customers, the pond, the cup and the plant all react. The window follows the real time of day, and the plant grows as you work.
- **Shifts** are a 60-second game. Each drink served unlocks one.
- Time doesn't count while the laptop is asleep.

## Files
| File | What it does |
|---|---|
| `core.js` | The rules: timing, breaks, which sites are closed, receipt lines, customers |
| `sw.js` | Runs in the background: watches tabs, closes sites, draws the icon |
| `popup.js` | Everything in the popup |
| `closed.js` | The page shown instead of a closed site |
| `art.js` | All the drawings |
| `fun.js` | Speech bubbles, wandering eyes, falling boba and sounds |
| `test/` | Tests for the rules. Run `node --test test/core.test.mjs` |

## Privacy
Quiet Pond looks at your tabs only during a session. It saves session names, captions, site names, page titles and minutes in Chrome on this computer. It makes no network requests. Incognito windows are ignored.

## Limits
- Chrome extensions can only close websites, not Mac apps like Discord or Messages.
- You can always turn an extension off, so this helps with habits, not willpower.

Fonts: Bricolage Grotesque and DM Sans, both under the SIL Open Font License (see `fonts/`).
