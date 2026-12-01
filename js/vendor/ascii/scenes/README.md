# ascii.rest seasonal scenes

Vendored, unmodified scene modules from [ascii.rest](https://ascii.rest/) by
[@bas3line](https://github.com/bas3line), MIT licensed. See `../LICENSE`.

Downloaded on 2026-11-14 from the compiled modules the site serves:

| Local file | Source |
| --- | --- |
| `misty-forest.js` | https://ascii.rest/pieces/misty-forest.js |
| `cloud-sea.js` | https://ascii.rest/pieces/cloud-sea.js |
| `alpine-dawn.js` | https://ascii.rest/pieces/alpine-dawn.js |
| `snow-train.js` | https://ascii.rest/pieces/snow-train.js |

`js/season-field.js` maps the visitor's month to one of these scenes and draws
its frames in colour into the seasonal `<canvas>` background through
`js/season-canvas.js`. Each scene is 200×100 cells at 15 fps and exports its
own `meta`, including the `palette` and `ground` used for colour. The `<pre>`
in `index.html` remains the no-JS and failed-load fallback.
