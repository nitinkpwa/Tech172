# Tech 172 website
Next.js 14 (App Router) + TypeScript + Tailwind + Framer Motion, static export.
- `npm install` then `npm run dev`
- `npm run build` outputs static site to `out/`
## Cloudflare Pages
Build command `npm run build`, output directory `out`, Node 18+.
## Edit content
All copy, services, packages, contact placeholders and portfolio slots live in `lib/data.ts`.

## Cloudflare (Workers & Pages, Git deploy)
Build command: `npm run build` · Deploy command: `npx wrangler deploy` · Root directory: blank.
`wrangler.jsonc` tells Cloudflare to serve `./out` as static files, so it never tries to auto-configure a Next.js server.
