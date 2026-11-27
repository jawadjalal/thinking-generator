# Thinking States

An open-source interactive studio for crafting, previewing, and exporting kinetic AI thinking states from any logo.

Built by [Jawad Jalal](https://jawadjalal.com) — live at `jawadjalal.com/thinking` · [GitHub](https://github.com/jawadjalal/thinking-generator).

## Highlights

- **Logo-to-Matrix Upload:** Drop any SVG, PNG, JPG, or WebP logo and sample it live across `3×3` to `11×11` resolutions with threshold and invert controls.
- **8 Semantic Kinetic States:** `Thinking`, `Searching`, `Reading`, `Running`, `Browsing`, `Diffing`, `Verifying`, and `Shipping` — each expressed through distinct mathematical motion on one modular matrix.
- **Heavily Adjustable Controls:** Tune grid size, gap, corner radius, speed, floor contrast, spatial warp, stepped grayscale, synchronized text shimmer, and custom cell sculpting.
- **Cinema Reel Mode (`R`):** Chrome-free two-act showcase loop (`4×2` overview → zoomed solo close-ups → end card) with native 1080p 60fps `.webm` export.
- **1-Click Zero-Dependency Export (`E`):** Export standalone **React + TypeScript**, **Pure SVG + CSS**, or an **`AGENTS.md`** spec for coding agents.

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
