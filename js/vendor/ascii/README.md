# ascii.rest pieces

Vendored, unmodified modules from [ascii.rest](https://ascii.rest/) by
[@bas3line](https://github.com/bas3line), MIT licensed. See `LICENSE`.

Live pieces, mounted by `js/ascii-live.js`:

- `banner.js` — block-letter banners, including the glint effect.
- `fox.js` — a fox asleep on its tail.

Also vendored, currently unused:

- `radar.js` — rotating radar sweep.

Seasonal field, picked by `js/season-field.js` and animated in the background:

- `scenes/misty-forest.js` — spring.
- `scenes/cloud-sea.js` — summer.
- `scenes/alpine-dawn.js` — autumn.
- `scenes/snow-train.js` — winter.

The seasonal scenes are 200×100 cells; see `scenes/README.md` for their source
URLs. Their frames are drawn in their original palettes and ground colours on a
canvas by `js/season-canvas.js`, a renderer adapted from ascii.rest's `mount`
(MIT). The static autumn wind frame in `index.html` is the no-JS fallback and
also covers a failed scene load.
