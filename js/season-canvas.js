// SUNSHINE — colour renderer for the seasonal scenes.
//
// Adapted from ascii.rest's mount() by @bas3line (MIT); see
// js/vendor/ascii/LICENSE. Each (glyph, palette) pair is drawn once into an
// atlas and copied from there into its cell, and a frame redraws only the
// cells that changed since the last one. That keeps a 200×100 colour scene
// cheap enough to run as a page background.
//
// The worker owns the scene and sends the text plus one palette index per
// cell; this file only draws them.

const MAX_CELL_PX = 16;
const ATLAS_SLOTS = 1024;
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

export function createRenderer(canvas, meta) {
    const cols = meta.cols || 200;
    const rows = meta.rows || 100;
    const cell = meta.cell || 1;
    const palette = meta.palette && meta.palette.length ? meta.palette : ["#ecdfcc"];
    const ground = meta.ground || null;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");

    const atlas = document.createElement("canvas");
    const actx = atlas.getContext("2d");
    if (!actx) throw new Error("Canvas 2D is not available");

    const slots = new Map();
    let width = 0;
    let w = 0;
    let h = 0;
    let sw = 0;
    let sh = 0;
    let pw = 0;
    let ph = 0;
    let xs = new Int32Array(0);
    let ys = new Int32Array(0);
    let gx = new Int32Array(0);
    let gy = new Int32Array(0);
    let lastText = "";
    const lastColor = new Uint8Array(cols * rows);
    let full = true;

    function size() {
        width = canvas.clientWidth;
        if (!width) return;

        // Cap the backing store: a scene cell is a dot, so 16 device pixels
        // per cell is already generous, and it keeps 4K canvases affordable.
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = Math.min((width * dpr) / cols, MAX_CELL_PX);
        h = w * cell;
        sw = Math.ceil(w);
        sh = Math.ceil(h);
        pw = sw + 2;
        ph = sh + 2;

        canvas.width = Math.round(w * cols);
        canvas.height = Math.round(h * rows);
        atlas.width = pw * 32;
        atlas.height = ph * 32;

        xs = Int32Array.from({ length: cols + 1 }, (_, x) => Math.round(x * w));
        ys = Int32Array.from({ length: rows + 1 }, (_, y) => Math.round(y * h));
        gx = Int32Array.from({ length: cols }, (_, x) => Math.round(x * w + (w - sw) / 2));
        gy = Int32Array.from({ length: rows }, (_, y) => Math.round(y * h + (h - sh) / 2));

        slots.clear();
        full = true;
    }

    function glyph(code, index) {
        const key = code * 256 + index;
        let slot = slots.get(key);
        if (slot !== undefined) return slot;

        if (slots.size === ATLAS_SLOTS) {
            actx.clearRect(0, 0, atlas.width, atlas.height);
            slots.clear();
        }

        slot = slots.size;
        const x = (slot % 32) * pw + 1;
        const y = Math.floor(slot / 32) * ph + 1;

        actx.font = `${w / 0.6}px ${FONT}`;
        actx.textAlign = "center";
        actx.textBaseline = "middle";
        actx.fillStyle = palette[index] || palette[0];

        // Keep a tall glyph inside its slot so it cannot bleed into a
        // neighbouring cell's copy.
        actx.save();
        actx.beginPath();
        actx.rect(x - 1, y - 1, pw, ph);
        actx.clip();
        actx.fillText(String.fromCharCode(code), x + sw / 2, y + sh / 2);
        actx.restore();

        slots.set(key, slot);
        return slot;
    }

    function draw(text, color) {
        if (!w || !text) return;

        // The changed-cell test walks both frames character by character, so a
        // scene that changes its line widths needs a full repaint instead.
        if (text.length !== lastText.length) full = true;

        if (ground) ctx.fillStyle = ground;
        if (full) {
            if (ground) ctx.fillRect(0, 0, canvas.width, canvas.height);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        for (let k = 0, x = 0, y = 0; k < text.length; k++) {
            const code = text.charCodeAt(k);
            if (code === 10) {
                x = 0;
                y++;
                continue;
            }
            if (x >= cols || y >= rows) break;

            const i = y * cols + x;
            if (!full && code === lastText.charCodeAt(k) && (!color || color[i] === lastColor[i])) {
                x++;
                continue;
            }

            const x0 = xs[x];
            const y0 = ys[y];
            const cw = xs[x + 1] - x0;
            const ch = ys[y + 1] - y0;

            if (!full) {
                if (ground) ctx.fillRect(x0, y0, cw, ch);
                else ctx.clearRect(x0, y0, cw, ch);
            }

            if (code !== 32) {
                const slot = glyph(code, color ? color[i] : 0);
                ctx.drawImage(
                    atlas,
                    (slot % 32) * pw + 1 + x0 - gx[x],
                    Math.floor(slot / 32) * ph + 1 + y0 - gy[y],
                    cw,
                    ch,
                    x0,
                    y0,
                    cw,
                    ch
                );
            }
            x++;
        }

        lastText = text;
        if (color) lastColor.set(color);
        full = false;
    }

    function resize() {
        size();
        draw(lastText, lastColor);
    }

    size();

    return { draw, resize };
}
