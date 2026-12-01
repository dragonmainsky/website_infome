// SUNSHINE — seasonal scene worker.
// Builds and advances the ascii.rest scene away from the main thread. The page
// sends one scene name, then pause/resume messages; frames come back one at a
// time and are acknowledged, so a slow paint never queues a backlog.
//
// Each frame carries the scene text and one palette index per cell, which
// js/season-canvas.js draws in the scene's original colours.
//
// Vendored scenes live in js/vendor/ascii/scenes/ and are MIT licensed; see
// js/vendor/ascii/LICENSE.

let frame = null;
let meta = null;
let fps = 15;
let time = 0;
let timer = 0;
let paused = true;
let waitingForAck = false;

function sendFrame() {
    if (!frame || waitingForAck) return;

    const color = new Uint8Array(meta.cols * meta.rows);
    const text = frame(time, { color });

    waitingForAck = true;
    self.postMessage(
        { type: "frame", text, color: color.buffer },
        [color.buffer]
    );
}

function tick() {
    time += 1 / fps;
    sendFrame();
}

function play() {
    paused = false;
    if (timer || !frame) return;
    timer = setInterval(tick, 1000 / fps);
}

function pause() {
    paused = true;
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
}

async function start(scene, at, startPaused) {
    pause();
    paused = Boolean(startPaused);
    frame = null;
    meta = null;
    waitingForAck = false;

    try {
        const mod = await import(`./vendor/ascii/scenes/${scene}.js`);
        const source = mod.meta || {};

        frame = mod.default();
        meta = {
            cols: source.cols || 200,
            rows: source.rows || 100,
            cell: source.cell || 1,
            palette: source.palette || [],
            ground: source.ground || null
        };
        fps = source.fps || 15;
        time = at || 0;

        self.postMessage({
            type: "ready",
            cols: meta.cols,
            rows: meta.rows,
            cell: meta.cell,
            fps,
            palette: meta.palette,
            ground: meta.ground
        });

        sendFrame();
        if (!paused) play();
    } catch (error) {
        self.postMessage({ type: "error", message: String(error) });
    }
}

self.addEventListener("message", event => {
    const message = event.data || {};
    if (message.type === "start") {
        start(message.scene, message.at, Boolean(message.paused));
    } else if (message.type === "ack") {
        waitingForAck = false;
    } else if (message.type === "pause") {
        pause();
    } else if (message.type === "resume") {
        play();
    }
});
