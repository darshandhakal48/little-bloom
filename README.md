# A Little Bloom

An intimate, single-page interactive 3D bouquet gift experience built with Next.js 16, React Three Fiber, Three.js, GSAP, and Tailwind CSS v4.

## Architecture

- `src/app/` — Thin Next.js App Router entry (`layout.tsx`, `page.tsx`, `manifest.ts`, `robots.ts`, `sitemap.ts`, `globals.css`)
- `src/features/bouquet/` — Cohesive bouquet feature module:
  - `components/` — Experience shell, WebGL canvas, loading veil, opening invitation, editorial overlay, interactive controls, and fallback UI
  - `scene/` — 3D bouquet assembly, procedural studio wrapping/ribbon, camera rig, and studio lighting/background
  - `timeline/` — Deterministic GSAP cinematic timeline and experience state machine
  - `config/` — Brand/copy, camera presets, cinematic timing, interaction, palette, and adaptive quality tiers
  - `hooks/` — Adaptive quality, viewport profile, reduced motion, and WebGL capability hooks
  - `types/` — Experience and asset TypeScript definitions
  - `utils/` — Experience state helpers
- `src/shared/` — Shared environment validation (`env.ts`), Google Fonts (`fonts.ts`), and class-name helper (`utils.ts`)

## Getting Started

```bash
pnpm install
pnpm run dev
```

## Verification

```bash
pnpm exec tsc --noEmit && pnpm run lint && pnpm run test && pnpm run build
```

## Deployment Checklist (Vercel)

1. **Environment Variables** (optional, see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL`: Production origin (e.g. `https://your-domain.com`) for canonical URLs, OpenGraph images, `robots.txt`, and `sitemap.xml`.
   - `NEXT_PUBLIC_ALLOW_INDEXING`: Defaults to `"false"` (`noindex, nofollow`). Set to `"true"` only if you want search engines to index the site.
2. **Pre-Deploy Gate**:
   - Confirm `pnpm install --frozen-lockfile` succeeds and `pnpm exec tsc --noEmit && pnpm run lint && pnpm run test && pnpm run build` passes with zero errors and zero warnings.
3. **Post-Deploy Smoke Checks**:
   - Load `/` on desktop and mobile: verify the **Opening Invitation** renders, clicking **Open your little surprise ♡** triggers the **Cinematic Reveal**, and **Interactive Exploration** allows orbit/zoom/reset/replay.
   - Verify `/manifest.webmanifest`, `/robots.txt`, and `/og/a-little-bloom-og.png` return `200 OK`.
   - Verify `/?fallback=webgl` renders the static fallback bouquet portrait cleanly.
