# Drag Video Maker

A small web app that turns a still image, a video and a "drag" image into a short rendered MP4 — the still appears, a card is dragged in from the bottom-right corner, and the video fades in once it's "dropped". Output supports 9:16, 16:9 and 1:1 at 1080p, 30 fps.

The animation is built with [Remotion](https://www.remotion.dev/). A small Express server hosts the upload UI and drives `@remotion/renderer` to produce the MP4.

---

## For team members (after setup)

1. Open the project folder in Finder.
2. Double-click **`Start.command`**. A Terminal window opens and the browser opens at `http://localhost:4000`.
3. Drop in a still image, a video and a drag image. Set the durations and aspect ratio. Click **Render video**.
4. When you're done, **press Ctrl+C** in the Terminal window or just close it. That stops the server.

The first launch installs dependencies and may take a minute or two; subsequent launches start in a few seconds.

> **First-time gotcha (macOS):** the very first time you double-click `Start.command`, macOS may say "cannot be opened because it is from an unidentified developer". Right-click (or Control-click) the file → **Open** → **Open** in the dialog. After that, double-clicking works normally.

---

## Setup checklist for a new computer (maintainer)

Do these steps once on each team member's Mac.

### 1. Install Node.js

Download and install the **LTS** build from <https://nodejs.org>. This also gives you `corepack`, which is what we use to provide `pnpm` without a separate install.

Verify in Terminal:

```bash
node -v   # any v20+ is fine
```

### 2. Enable corepack (once per machine)

```bash
corepack enable
```

This makes `pnpm` available system-wide. No separate `npm install -g pnpm` needed.

### 3. Clone the project

Pick a stable location, e.g. inside the user's home folder:

```bash
cd ~
git clone https://github.com/mikitane/RemotionDragAnimation.git
cd RemotionDragAnimation
```

### 4. Install dependencies

```bash
pnpm install
```

(`Start.command` will also do this automatically the first time it's run, but doing it now means the first launch is fast.)

### 5. Smoke-test

```bash
pnpm start
```

Open <http://localhost:4000>, render a short test, then press Ctrl+C.

### 6. Make the launcher easy to find

`Start.command` lives at the project root. To make it more discoverable for team members, you can either:

- **Drag a shortcut to the Desktop:** in Finder, hold ⌘+⌥ and drag `Start.command` to the Desktop — this creates an alias.
- **Pin to the Dock:** drag `Start.command` to the right side of the Dock (the documents/folders side).
- **Rename:** the file can be called anything, as long as it ends in `.command`.

The first run still triggers macOS Gatekeeper (see "First-time gotcha" above) — best to do that first run yourself so the user never sees it.

---

## How it works (for maintainers)

- `pnpm start` runs `tsx watch server/server.ts`, which:
  - Serves the UI from [`server/ui/index.html`](server/ui/index.html) at `/`.
  - Bundles the Remotion project once at startup (cached, reused for every render).
  - Accepts uploads at `POST /api/render`, stores them under `uploads/<id>/`, calls `selectComposition` + `renderMedia` from `@remotion/renderer`, writes `renders/<id>.mp4` and returns its URL.
- The animation lives in [`src/Pair.tsx`](src/Pair.tsx) with three compositions registered in [`src/Root.tsx`](src/Root.tsx) for the three aspect ratios.
- Static overlays for each aspect ratio live in `public/overlays/<aspect>/`. Shared cursor and click-burst PNGs live in `public/assets/`. SFX too: `public/assets/mouse-click.mp4` and `public/assets/drag-complete.mp4`.

### Useful commands

| Command | What it does |
|---|---|
| `pnpm start` | Run the web UI server with file-watch reload. |
| `pnpm studio` | Open the Remotion Studio (only useful for animation debugging). |
| `pnpm exec remotion render DragVideo-9x16 out.mp4` | Render straight from the CLI without the UI. |
| `npx tsc --noEmit` | Type-check the codebase. |

### Where things end up

- `uploads/<id>/` — temporary copies of each render's input files. Cleaned up automatically after render finishes.
- `renders/<id>.mp4` — finished videos. Kept around. Delete the folder if it grows too large.
- `.uploads/` — Multer's scratch directory.

All three are gitignored.

---

## Troubleshooting

**"command not found: pnpm" when running Start.command**
Run `corepack enable` once in Terminal, then try again. Step 2 above.

**"node: command not found"**
Node isn't installed. Step 1 above.

**Render fails with "Error loading image"**
Usually a stale Remotion bundle. Restart `Start.command` (close the Terminal window, double-click again).

**Port 4000 already in use**
Either another instance is running, or another app grabbed the port. Run `lsof -ti :4000 | xargs kill` to free it, or set a different port: `PORT=4100 pnpm start`.

**The first render is slow**
The Remotion bundle is built lazily on first request. Subsequent renders reuse the cached bundle and are much faster.
