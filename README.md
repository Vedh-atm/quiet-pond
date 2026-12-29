# Quiet Pond

**A tiny café in your toolbar.** Your to-do is the order, Chungus the duck makes the drink, and distracting sites stay closed until you finish.

<img src="docs/demo.gif" width="300" alt="Petting the duck, dropping boba into a cup, finishing a session and opening a box to meet Miso the cat">

## Why I made this
I get distracted when I study, and most site blockers feel like a punishment. I'm also the person who drank 172 matchas and bobas in a year and collects blind boxes. So I built the version I'd actually want to open: a café that rewards you for working instead of scolding you for stopping.

A few choices I care about:
- **The clock counts up.** A session is as long as you need, and there's no countdown to race.
- **Breaks are real, but they end.** Everything opens for 15 minutes. Miss the end and the session closes.
- **New customers are a mystery.** You only find out who came by when you finish.
- **It stays private.** Everything is saved on your computer, and nothing is sent anywhere.

![The café during a session, the collection of regulars, and a receipt for the day](docs/screens.png)

Try to open Instagram, and Chungus has thoughts:

![A page that says Instagram is closed while you work, with the duck holding a closed sign and saying nope](docs/closed.png)

## Install
1. Click **Code**, then **Download ZIP**, and unzip it somewhere it can stay. Or run `git clone https://github.com/Vedh-atm/quiet-pond.git`.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the folder that has `manifest.json` in it.
4. Click the puzzle piece in the toolbar and pin Quiet Pond.

To update, replace the files in the same folder so your journal is kept, then click the reload arrow on the extension's card.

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

## How it’s built
Plain JavaScript with no libraries or build step, on Chrome’s Manifest V3. The rules live in one file with no browser code, so they can be tested on their own. The toolbar icon is drawn live, so the cup can fill as you work.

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

Designed by [Vedh Atmakuri](https://vedh-atmakuri.vercel.app/), built with help from Claude.
