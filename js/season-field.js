// SUNSHINE — seasonal field.
// Picks an animated scene from ascii.rest by the visitor's real-world season
// and draws it in the scene's original palette behind the page. The scene runs
// in a worker so its frames never block the main thread; the canvas renderer
// redraws only the cells that changed. The field freezes when the visitor
// prefers reduced motion and when the tab is hidden.
//
// Meteorological seasons, northern hemisphere:
//   spring  Mar–May   misty forest
//   summer  Jun–Aug   cloud sea
//   autumn  Sep–Nov   alpine dawn
//   winter  Dec–Feb   snow train
//
// Vendored from ascii.rest by @bas3line (MIT); see js/vendor/ascii/LICENSE.

import { createRenderer } from "./season-canvas.js?v=2";

const seasons = [
    {
        key: "spring",
        months: [2, 3, 4],
        scene: "misty-forest",
        at: 18
    },
    {
        key: "summer",
        months: [5, 6, 7],
        scene: "cloud-sea",
        at: 20
    },
    {
        key: "autumn",
        months: [8, 9, 10],
        scene: "alpine-dawn",
        at: 24
    },
    {
        key: "winter",
        months: [11, 0, 1],
        scene: "snow-train",
        at: 12
    }
];

const month = new Date().getMonth();
const season = seasons.find(item => item.months.includes(month)) || seasons[2];

document.documentElement.dataset.season = season.key;

const art = document.getElementById("season-art");
const fallback = document.getElementById("season-fallback");

if (art) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const field = art.parentElement;

    let worker = null;
    let renderer = null;
    let paused = reducedMotion.matches || document.hidden;
    let cols = 200;
    let rows = 100;
    let cell = 1;
    let palette = null;
    let ground = null;
    let resizeRequest = 0;
    let drawn = false;

    function fit() {
        const width = field ? field.clientWidth : window.innerWidth;
        const height = field ? field.clientHeight : window.innerHeight;
        const scale = Math.max(width / cols, height / (rows * cell));
        art.style.width = `${cols * scale}px`;
        art.style.height = `${rows * cell * scale}px`;
        if (renderer) renderer.resize();
    }

    function stopWorker() {
        if (!worker) return;
        worker.terminate();
        worker = null;
    }

    function boot() {
        try {
            worker = new Worker(
                new URL("./season-worker.js?v=3", import.meta.url),
                { type: "module" }
            );
        } catch (error) {
            console.warn("Could not start the seasonal scene worker:", error);
            return;
        }

        worker.addEventListener("message", event => {
            const message = event.data || {};

            if (message.type === "ready") {
                cols = message.cols || cols;
                rows = message.rows || rows;
                cell = message.cell || cell;
                palette = message.palette && message.palette.length
                    ? message.palette
                    : ["#ecdfcc"];
                ground = message.ground || null;
            } else if (message.type === "frame") {
                if (!renderer) {
                    art.hidden = false;
                    fit();
                    try {
                        renderer = createRenderer(art, {
                            cols,
                            rows,
                            cell,
                            palette,
                            ground
                        });
                    } catch (error) {
                        console.warn("Could not draw the seasonal scene:", error);
                        art.hidden = true;
                        stopWorker();
                        return;
                    }
                    if (fallback) fallback.hidden = true;
                }

                try {
                    renderer.draw(
                        message.text,
                        message.color ? new Uint8Array(message.color) : null
                    );
                } catch (error) {
                    console.warn("Could not draw the seasonal scene:", error);
                    if (!drawn) {
                        art.hidden = true;
                        if (fallback) fallback.hidden = false;
                    }
                    stopWorker();
                    return;
                }
                drawn = true;

                if (worker) worker.postMessage({ type: "ack" });
            } else if (message.type === "error") {
                console.warn("Could not load the seasonal scene:", message.message);
                stopWorker();
            }
        });

        worker.addEventListener("error", event => {
            console.warn(
                "Could not run the seasonal scene worker:",
                event.message || event
            );
            stopWorker();
        });

        worker.postMessage({
            type: "start",
            scene: season.scene,
            at: season.at,
            paused
        });
    }

    function syncPlayback() {
        paused = reducedMotion.matches || document.hidden;
        if (!worker) return;
        worker.postMessage({ type: paused ? "pause" : "resume" });
    }

    window.addEventListener("resize", () => {
        if (resizeRequest) return;
        resizeRequest = requestAnimationFrame(() => {
            resizeRequest = 0;
            fit();
        });
    }, { passive: true });

    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);

    // Let the first paint settle before paying for the worker boot. The
    // static autumn frame in index.html shows until the first scene frame.
    const schedule = window.requestIdleCallback
        ? callback => window.requestIdleCallback(callback, { timeout: 1500 })
        : callback => window.setTimeout(callback, 250);
    schedule(boot);
}
