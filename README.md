# Thinking States

An open-source interactive studio for crafting, previewing, and exporting kinetic AI thinking states.

Built by [Jawad Jalal](https://jawadjalal.com) — live at `jawadjalal.com/thinking`.

## Highlights

- **8 Semantic Kinetic States:** `Thinking`, `Searching`, `Reading`, `Running`, `Browsing`, `Diffing`, `Verifying`, and `Shipping` — each expressed through distinct mathematical motion on a single cohesive modular matrix.
- **Synchronized Text Shimmer:** Left-to-right label illumination phase-locked to the animation cycle.
- **Brand Presets & Custom Mask Sculptor:** Includes **Tembo**, **Matrix Sphere**, and **Minimal** presets, plus an interactive click-to-sculpt mask editor with symmetry locks.
- **Cinema Reel Mode (`R`):** Chrome-free, two-act 11-second showcase loop (`4×2` system overview → zoomed solo close-ups → end card) with native client-side `.webm` video recording.
- **1-Click Zero-Dependency Export (`E`):** Export standalone **React + TypeScript**, **Pure SVG + CSS**, or an **`AGENTS.md`** prompt spec for coding agents (Tembo, Claude Code, Cursor, Codex).

## Local Development

```bash
pnpm install
pnpm dev
```

## Deploying to `jawadjalal.com/thinking`

This repo uses `base: './'` and includes a `vercel.json` so it works at root or mounted under `/thinking`:

```bash
vercel --prod
```

If `jawadjalal.com` is a separate Vercel project, add a rewrite in your main site's `vercel.json`:

```json
{
  "rewrites": [
    {
      "source": "/thinking",
      "destination": "https://<your-thinking-states-deployment>.vercel.app/"
    },
    {
      "source": "/thinking/:path*",
      "destination": "https://<your-thinking-states-deployment>.vercel.app/:path*"
    }
  ]
}
```
