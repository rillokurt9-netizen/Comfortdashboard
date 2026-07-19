# Comfort Dashboard

A warm, private Progressive Web App that plays out small "comfort scenes"
with a companion character — tea, rest, a heating pad, and reassurance —
for a rough day. No frameworks, no build step, no image assets: everything
is hand-built with HTML, CSS, and vanilla JavaScript (ES Modules).

## Running it

**Option A — just open it.** Double-click `index.html`. Everything works
except the service worker (browsers block `serviceWorker.register` on the
`file://` protocol), so treat that as optional offline polish, not a
requirement.

**Option B — serve it locally** (recommended, enables the service worker
and installability):

```bash
# Any static file server works. For example:
npx serve .
# or
python3 -m http.server 8080
```

Then open the printed local URL in your browser. On mobile Safari/Chrome
you can "Add to Home Screen" once served over `http(s)`.

## Project structure

```
comfort-dashboard/
├── index.html            # App shell markup
├── manifest.json          # PWA manifest (icons, theme color, display mode)
├── service-worker.js       # Offline app-shell caching
│
├── assets/
│   ├── icons/              # App icon (SVG + generated PNGs)
│   ├── sounds/              # Empty by design — see its README.md
│   └── images/              # Empty by design — see its README.md
│
├── css/
│   ├── reset.css            # Minimal modern reset
│   ├── variables.css         # Design tokens (color, type, spacing, motion)
│   ├── base.css               # Base element styles, focus states
│   ├── layout.css              # App shell / structural layout
│   ├── components.css           # Buttons, cards, chips, panels, switches
│   ├── animations.css            # All keyframes, gated by prefers-reduced-motion
│   └── themes.css                 # Morning / afternoon / evening / night palettes
│
└── js/
    ├── app.js             # Entry point — wires every module to the DOM
    ├── scenes.js           # Scene data + SceneManager (transitions, selection)
    ├── avatar.js            # Mini-Me SVG avatar + its state machine
    ├── speech.js             # Speech bubble (typewriter reveal, ARIA live)
    ├── particles.js           # Floating decorations (hearts/stars/petals/sparkles)
    ├── sound.js                 # Ambient sound engine (synthesized via Web Audio)
    ├── storage.js                 # localStorage wrapper + typed app-state helpers
    ├── content.js                   # Love notes + daily affirmations copy
    └── utils.js                       # Small shared helpers
```

## How scenes work

Each scene in `js/scenes.js` is a plain config object:

```js
{
  id: 'tea-time',
  title: 'Tea Time',
  background: 'linear-gradient(...)',
  avatarState: 'reach',     // pose while the gesture plays
  heldItem: 'mug',           // what's in Mini-Me's hand
  particleKind: 'sparkles',   // background decoration during this scene
  speech: 'Hey beautiful...',  // typed into the speech bubble
  settleState: 'hold',           // pose once the gesture finishes
}
```

`SceneManager`:
- Keeps the list of scenes and remembers the current one.
- `playRandom()` picks a random scene that **isn't** the one currently
  showing, so tapping the main CTA never repeats itself twice in a row.
- `playScene(id)` runs a 400ms fade + scale transition out of the old
  scene, applies the new scene's background/avatar/particles, fades back
  in, then types out the dialogue.
- The last scene shown is saved to `localStorage` and resumed on reload.

### Adding a new scene

Add another object to the `SCENES` array in `js/scenes.js` with a unique
`id`. Nothing else needs to change — the main CTA and `playRandom()` will
pick it up automatically. If it needs a new held item, add an SVG snippet
to the `HELD_ITEMS` map in `js/avatar.js`.

## How the avatar works

`Avatar` (`js/avatar.js`) renders one SVG figure with named parts (`.avatar-body`,
`.avatar-arm--left/right`, `.avatar-eye` x2, `.avatar-mouth`, a held-item slot,
and a heart-emit group). Calling `avatar.setState('hug')` sets a
`data-state="hug"` attribute on the root element; `css/animations.css`
keys its keyframes off that same attribute, so JS never manipulates
animation directly — it just declares *what* pose to be in.

States: `idle`, `blink` (always-on via CSS, independent of pose), `smile`,
`walk`, `reach`, `layDown`, `hold`, `heart`, `breathing`, `hug`, `wave`.

### Replacing the SVG with illustrated sprites

See `assets/images/README.md` — in short, swap the markup in
`Avatar._buildSVG()` for an `<img>` tag and keep the same `data-state`
attribute; everything else (scenes, CSS, transitions) keeps working
unchanged.

## Customizing colors

All color values are CSS custom properties in `css/variables.css`
(`--color-bg`, `--color-primary`, etc.) and are overridden per time-of-day
in `css/themes.css` via `:root[data-theme="..."]`. Change either file —
nothing else references raw hex values.

## Ambient sound

Rain, piano, fireplace, and ocean are **synthesized live** with the Web
Audio API (`js/sound.js`) rather than loaded from audio files, so there's
nothing to download or go missing. See `assets/sounds/README.md` if you'd
rather swap in real recordings.

## Persistence

Stored in `localStorage` under the `comfort-dashboard:` namespace (see
`js/storage.js`, with an in-memory fallback if storage is unavailable,
e.g. private browsing):

- Last scene shown
- Theme override (or automatic-by-time)
- Today's affirmation (re-rolls once per calendar day)
- Sound settings (muted state, active ambience, volume)
- Selected mood
- Reduced-motion override

## Accessibility

- Respects `prefers-reduced-motion`: particles don't spawn, most keyframe
  animations are disabled via the `.motion-reduced` class, and speech types
  out instantly instead of character-by-character. A manual override lives
  in Settings for people who want more/less motion than their OS default.
- Full keyboard support: every control is a real `<button>`/`<select>`,
  panels trap focus to their first focusable element on open and close on
  `Escape` or backdrop click.
- Visible focus ring (`:focus-visible`) on every interactive element.
- ARIA: speech bubble is `role="status"` + `aria-live="polite"`; panels are
  `role="dialog"` with `aria-modal` and labelled titles; icon-only buttons
  have `aria-label`; decorative SVG/particles are `aria-hidden`.
- A skip link jumps straight to the main content for screen reader and
  keyboard users.

## Deploying

This is a static site — any static host works:

- **Netlify / Vercel**: drag-and-drop the `comfort-dashboard` folder, or
  connect a git repo pointing at it.
- **GitHub Pages**: push this folder to a repo and enable Pages on the
  branch/folder.
- **Any web server** (nginx, Apache, Caddy): point the document root at
  this folder — no build step required.

Because paths in `manifest.json`, `service-worker.js`, and `index.html`
are all relative, the app works whether it's deployed at a domain root
(`https://example.com/`) or a subpath (`https://example.com/comfort/`).
