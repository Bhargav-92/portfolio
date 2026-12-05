# Bhargav Thakar

A little village. A developer's world.

Explore Bhargav Thakar’s portfolio from Chai Pe Charcha Chowk. Walk into the bookshop for his story, visit the Innovation Workshop for public projects, or talk to the developer with the laptop to find him on GitHub.

![The playable village in a desktop browser](docs/village-desktop.png)

## Explore

| Place | What’s inside |
| --- | --- |
| My Residence | Introduction, location, availability and social links |
| Story House | Background, education, interests and languages |
| Innovation Workshop | Searchable public GitHub catalogue and repository details |
| Developer Workshop | Skills grouped by discipline |
| Career Office | Professional timeline, achievements and downloadable résumé |
| Village Post Office | Contact information and an email draft form |
| Chai Pe Charcha Chowk | Chaiwala, social characters and village conversations |

Use WASD or arrow keys to walk and E to interact. Clicking a building, its sign or a villager walks the player there. On touchscreens, drag the joystick or tap the scene. The Village guide also offers keyboard-accessible destinations. Escape closes a dialogue. The position is saved for the current browser tab, including trips to the conventional portfolio at `/portfolio`.

## Run locally

Use Node.js 24 and the pnpm version pinned in `package.json`. Run these commands from the portfolio checkout.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open `http://localhost:3000`. For a production build, run `corepack pnpm build` and `corepack pnpm start`. The existing Next.js/Vercel setup and Vercel Analytics integration are retained. The two main routes are `/` and `/portfolio`. The sitemap, robots file and social preview are included.

## Public project data

Both routes use the same service. It reads every page of the owner's public GitHub REST listing, validates records with Zod, verifies ownership and public visibility, and defaults to recently updated projects. Edit `features/github/config.ts` for exclusions. The portfolio itself and the account’s profile repository are excluded, along with personal portfolios identified by repository name or topics.

The public endpoints are `/api/projects` and `/api/projects/[name]`. Details are loaded on demand. They include language data, the default-branch README, source and available homepage links, and images provided by the repository. README markup is parsed and sanitized. Relative image and document links resolve against the README location. Screenshot discovery also checks named screenshot or preview files in the root and images in top-level screenshot or preview directories.

The server cache revalidates hourly. A warm instance can serve its last successful catalogue during an upstream failure. A cold deployment without cached data shows the error and retry control. A GitHub rate-limit response carries a retry interval.

| Environment variable | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | Optional, server-only credential for a higher GitHub request allowance. Public repository read access is sufficient. |

For local development, put the optional token in `.env.local`. On Vercel, use the project’s environment settings. The village works without a token. The post office opens an addressed draft in the visitor’s email app. The visitor reviews and sends it there.

## Code and artwork

- `app/` contains App Router entries, metadata and API endpoints.
- `features/village/` contains the React interface and lazy-loaded Phaser engine. Movement, pathfinding, actors, scenery, audio and environmental animation have separate modules.
- `features/portfolio/` contains shared content, section components, conversations and verified profile data.
- `features/github/` contains the server integration, schemas, gallery and sanitized document renderer.
- `public/assets/village/` contains the texture atlas, individual portraits, Tiled map, terrain tiles, preview and asset manifest.

Open `mohalla.tmj` in Tiled to inspect Ground, Buildings, Decoration, Collision, Entrances and Villagers. World coordinates use pixels. Sprites use a bottom-center origin. Terrain tiles and static shadows are painted once into an offscreen texture. Actors and buildings are rendered independently and sorted by their feet. The navigation grid uses the collision layer for walking and routing.

The checked-in PNGs are ready to use. To rebuild terrain from the layout recipe, install Python and Pillow and run `python scripts/build_world.py`, followed by `python scripts/export_art.py`. To replace sprites, supply five transparent source sheets to `scripts/pack_art.py` in the order buildings, props, traveler, villagers and gardens. Adjust its crop boundaries to the new sheets. Run the export script again for portraits, the manifest and preview. The final prompts are in [the artwork notes](docs/asset-prompts.md).

The village art was generated for this portfolio. Terrain, effects and synthesized ambient sound were authored for the project. Atlas frame dimensions and animation definitions are in `sprites.json` and `manifest.json`. Self-hosted Press Start 2P and DM Sans are distributed under the SIL Open Font License 1.1. Their license files are in `public/licenses/`. Bhargav’s GitHub avatar and supplied résumé are personal portfolio assets.

## Content provenance

The original portfolio at commit `0f3561b` and the supplied four-page résumé and certificates establish the professional content. The Career Office and Quick Portfolio serve the supplied PDF byte-for-byte. The attached MCA certificate records the degree award in December 2025 and supersedes the ongoing status on the résumé page. The LinkedIn destination is the one supplied by the owner. The X link comes from the owner's public GitHub profile README. The photographer has dialogue only because no verified Instagram URL was available.

## Verification

```sh
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm build
corepack pnpm exec playwright install chromium
corepack pnpm test
```

Playwright starts the production server on port 4317. Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome instead. Tests cover routing and collision against the shipped map, desktop and mobile interactions, all six buildings, social dialogue, settings, position restoration, GitHub pagination and live endpoints, project filters, résumé downloads and axe accessibility checks. Browser captures are written to `test-results/views/`.

## Review notes

Mobile verification uses Chrome touch emulation. Rendering speed and fullscreen support depend on the browser and device. Reduced-motion preferences suppress ambient movement and NPC patrols. Audio begins only after the sound control is activated. The village was designed from the written brief and generated assets. A separate visual reference image was unavailable for direct comparison.
