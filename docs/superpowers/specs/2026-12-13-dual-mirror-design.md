# Dual Mirror: Combined Edition 01 Design

Date: 2026-12-13
Status: Awaiting written-spec review

## Objective

Merge the two existing Mirror City experiences into one Edition 01 interface without changing their artistic languages:

- **CHINA → UNITED STATES** keeps the Chinese-media lens, ink-wash city, Chinese source text, and firework/ink dissolve.
- **UNITED STATES → CHINA** keeps the U.S.-mainstream-media lens, drip-paint city, English source text, and paint-rain dissolve.

The combined work is titled **Dual Mirror**. Edition 02 becomes a `COMING SOON` slot for a future work. The ten-lens suite must continue to contain ten lenses, but Edition 01 becomes the only active lens.

## User Experience

The combined artwork occupies one 16:9 stage. A fixed segmented control at the top center switches between two perspectives:

- `CHINA → UNITED STATES`
- `UNITED STATES → CHINA`

The inactive perspective is hidden after a 700 ms crossfade. The control uses `aria-pressed`, exposes a visible focus state, and can also be changed with the `1` and `2` keys. The active perspective is reflected in the URL query string:

- `/` or `/?perspective=cn-us` opens the China-to-U.S. view.
- `/?perspective=us-cn` opens the U.S.-to-China view.

Each perspective retains its existing controls, news evidence panel, regeneration behavior, source language, motion behavior, and dissolve effect. Switching perspectives does not erase either city, and switching back restores the prior generated city.

## Architecture

Create a new combined application at `mirror-city/dual/`.

The application owns:

- a shell page containing the perspective toggle and two embedded renderer surfaces;
- two independently initialized world services;
- mounted API and static routes for each renderer;
- separate persistent cache locations for the ink and drip perspectives;
- an aggregate health endpoint.

### Route layout

- `/` — Dual Mirror shell.
- `/ink/` — existing Chinese ink-wash U.S. city renderer.
- `/ink/api/world`, `/ink/api/refresh`, `/ink/api/health` — ink perspective data.
- `/drip/` — existing U.S. drip-paint Chinese city renderer.
- `/drip/api/world`, `/drip/api/refresh`, `/drip/api/health` — drip perspective data.
- `/api/health` — combined service status for the ink and drip perspectives.

The combined server mounts the existing request handlers under the two route prefixes. The existing renderer code remains the source of truth rather than being copied into a second implementation.

### Relative runtime URLs

The two renderer pages and API clients must use relative asset and API URLs so the same code works both:

- at its original root address; and
- when mounted under `/ink/` or `/drip/`.

This affects stylesheet, module, and `/api/*` references only. Rendering, motion, news extraction, and dissolve behavior must not change.

### Service lifecycle

On startup the combined server:

1. initializes both world services with separate data directories;
2. starts the HTTP server;
3. refreshes both perspectives in parallel;
4. retains each perspective's last successful snapshot if one source fails.

One perspective failing must not prevent the other perspective or the shell from loading.

## Combined Shell

The shell is a 16:9 presentation surface with two stacked renderer layers. The active layer receives pointer events; the inactive layer is visually hidden but remains loaded so switching back is immediate.

A small top-center identity label reads `DUAL MIRROR · TWO-WAY POLITICAL LENS`. The perspective control must not cover either renderer's title or action controls.

The shell itself contains no generated map and no news interpretation. All content remains inside the corresponding perspective renderer.

## Edition Registry and Suite

Edition 01 becomes:

- title: `Dual Mirror`
- lens: `Two-way political lens`
- subject: `United States / China`
- port: `4318`
- visual style: `ink-and-drip dual map`
- dissolve style: `ink fireworks and paint rain`
- status: `active`

Edition 02 becomes a reserved `COMING SOON` lens. Editions 03–10 remain reserved. The suite therefore shows:

- one active lens: Edition 01;
- nine coming-soon lenses: Editions 02–10.

The suite embeds only the combined Edition 01 URL. The Edition 01 lens thumbnail is redesigned as a split ink/drip mark. The suite selection, rotation, highlight, and dimming behavior remain unchanged.

## Deployment

The existing Edition 01 local port (`4318`) and public URL remain the entry point for the combined work. The public suite continues to embed that URL.

The existing Edition 02 implementation remains in the repository as reusable source and as the origin of the drip perspective. It is no longer referenced by the suite while the slot is reserved. A future Edition 02 can replace that slot without changing the combined Edition 01 architecture.

No new public local port is introduced for the combined work.

## Error Handling

- If the ink service is unavailable, the drip perspective and shell still load.
- If the drip service is unavailable, the ink perspective and shell still load.
- If both live refreshes fail, each renderer displays its existing labelled fallback state.
- Unknown perspective query values fall back to `cn-us`.
- The combined health endpoint reports each perspective independently and returns HTTP 200 while the shell can still render.

## Accessibility and Reduced Motion

- Perspective buttons expose clear selected state and keyboard focus.
- The current perspective is announced in a polite live region.
- If `prefers-reduced-motion: reduce` is active, the crossfade becomes an immediate visibility change.
- Existing iframe controls retain their own accessible labels.

## Testing

Automated tests must cover:

1. combined route mounting for both `/ink` and `/drip` APIs;
2. isolated failure of either perspective;
3. relative asset and API paths in both renderer documents;
4. the dual shell containing two perspective buttons and two renderer surfaces;
5. query-string perspective selection and fallback;
6. Edition registry containing one active and nine coming-soon lenses;
7. suite framing only the combined Edition 01 URL;
8. unchanged Edition 02 rendering, keyword-motion, and paint-rain tests;
9. the full existing test suite.

## Non-goals

- Do not merge the ink and drip visual styles into one hybrid painting.
- Do not combine the two news sources into one interpretation.
- Do not redesign either renderer's city grammar.
- Do not add a simultaneous split-screen comparison mode.
- Do not implement the future Edition 02 artwork in this change.

## Success Criteria

- One public Edition 01 interface switches cleanly between `CHINA → UNITED STATES` and `UNITED STATES → CHINA` while preserving each city's state.
- Both perspectives continue to show live/fallback news evidence and their original dissolve effects.
- The suite shows Edition 01 as the only active lens and Edition 02 as reserved.
- Existing Fog, Voice Trace, Edition 01 renderer behavior, and Edition 02 renderer behavior remain intact.
