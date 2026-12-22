/* VEXORA CINEMATIC PRELOADER - real progress, no dependencies */
(function () {
    var root = document.documentElement;
    var pre = document.getElementById("vxPre");
    if (!pre) { root.classList.remove("preloading"); return; }

    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var START = reduce ? 0 : 2800;     // when the bar is allowed to start moving (ms)
    var SPAN  = reduce ? 400 : 1700;   // fastest possible fill time (ms)
    var MAX   = 9000;                  // never wait longer than this (ms)

    /* Build the brand name letter by letter */
    var nameEl = pre.querySelector(".vx-name");
    var NAME = pre.getAttribute("data-name") || "VEXORA";
    NAME.split("").forEach(function (ch, i) {
        var s = document.createElement("span");
        s.textContent = ch;
        s.style.setProperty("--i", i);
        nameEl.appendChild(s);
    });
    nameEl.setAttribute("aria-label", NAME);

    /* REAL progress: fonts + every image + window load */
    var assets = 0, done = 0, loaded = document.readyState === "complete";
    function mark() { done++; }

    if (document.fonts && document.fonts.ready) {
        assets++;
        document.fonts.ready.then(mark, mark);
    }
    Array.prototype.forEach.call(document.images, function (img) {
        assets++;
        if (img.complete) { done++; return; }
        img.addEventListener("load", mark, { once: true });
        img.addEventListener("error", mark, { once: true });
    });
    window.addEventListener("load", function () { loaded = true; });

    function realProgress() {
        var a = assets ? done / assets : 1;
        return Math.min(1, 0.08 + 0.72 * a + (loaded ? 0.2 : 0));
    }

    /* Elements */
    var load = document.getElementById("vxLoad");
    var pct = document.getElementById("vxPct");
    var label = document.getElementById("vxLabel");
    var labels = ["INITIALIZING", "LOADING ASSETS", "SYNCING", "READY"];

    /* Floating particles */
    var canvas = document.getElementById("vxFx");
    var ctx = canvas && !reduce ? canvas.getContext("2d") : null;
    var parts = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), fxOn = !!ctx;

    function sizeFx() {
        if (!ctx) return;
        W = canvas.width = Math.floor(innerWidth * dpr);
        H = canvas.height = Math.floor(innerHeight * dpr);
    }
    function spawn(initial) {
        var z = Math.random();
        return {
            x: Math.random() * W,
            y: initial ? Math.random() * H : H + 10,
            z: z,
            r: (0.6 + z * 1.8) * dpr,
            v: (0.12 + z * 0.45) * dpr,
            d: (Math.random() - 0.5) * 0.15 * dpr,
            t: Math.random() * 6.28,
            c: Math.random() < 0.7 ? "0,217,255" : "22,119,255"
        };
    }
    if (ctx) {
        sizeFx();
        var n = innerWidth < 700 ? 26 : 52;
        for (var i = 0; i < n; i++) parts.push(spawn(true));
        window.addEventListener("resize", sizeFx);
    }
    function drawFx() {
        if (!fxOn) return;
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            p.y -= p.v; p.x += p.d; p.t += 0.03;
            if (p.y < -10) parts[i] = spawn(false);
            var a = (0.25 + p.z * 0.55) * (0.6 + 0.4 * Math.sin(p.t));
            ctx.fillStyle = "rgba(" + p.c + "," + (a * 0.18).toFixed(3) + ")";
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, 6.283); ctx.fill();
            ctx.fillStyle = "rgba(" + p.c + "," + a.toFixed(3) + ")";
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
    }

    /* Main loop */
    var t0 = null, last = 0, shown = 0, exiting = false;

    function exit() {
        if (exiting) return;
        exiting = true;
        pre.classList.add("vx-exit");
        setTimeout(function () { fxOn = false; }, 1300);
        setTimeout(function () {
            clearTimeout(window.vxSafety);
            if (pre.parentNode) pre.parentNode.removeChild(pre);
            root.classList.remove("preloading");
        }, reduce ? 150 : 1500);
    }

    function frame(now) {
        if (exiting && !fxOn) return;
        if (t0 === null) { t0 = now; last = now; }
        var el = now - t0, dt = Math.min((now - last) / 1000, 0.1);
        last = now;

        if (!exiting) {
            var cap = Math.max(0, Math.min((el - START) / SPAN, 1));
            var target = el > MAX ? 1 : Math.min(realProgress(), cap);
            shown += (target - shown) * Math.min(1, dt * 6);
            if (target >= 1 && shown > 0.995) shown = 1;

            load.style.setProperty("--p", shown.toFixed(4));
            pct.textContent = Math.floor(shown * 100) + "%";
            var li = shown >= 1 ? 3 : shown > 0.66 ? 2 : shown > 0.15 ? 1 : 0;
            if (label.textContent !== labels[li]) label.textContent = labels[li];

            if (shown >= 1) setTimeout(exit, 380);
        }
        drawFx();
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();