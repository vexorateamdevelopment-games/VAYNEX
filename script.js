/* ==========================================
   VAYNEX - MAIN JAVASCRIPT
   Play Beyond Limits.
========================================== */

const $ = id => document.getElementById(id);
const gameGrid = $("gameGrid"), gameCount = $("gameCount"), searchInput = $("search"),
      sortSelect = $("sort"), emptyState = $("emptyState"), emptyTitle = $("emptyTitle"),
      emptyText = $("emptyText"), homePage = $("homePage"), playerPage = $("playerPage"),
      playerTitle = $("playerTitle"), gameScreen = $("gameScreen"),
      playerDescription = $("playerDescription"), playerCategory = $("playerCategory"),
      playerInstructions = $("playerInstructions");

// GAME DATA (comes from games.js) - last game in the list = newest
const games = (typeof GAMES !== "undefined" && Array.isArray(GAMES) ? GAMES : [])
    .map((game, index) => ({ ...game, order: index }));

let selectedCategory = "all";
let currentGame = null;
const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[c]);
}

// Only allow safe URLs: https everywhere; http/file only while testing locally (Live Server)
function safeUrl(value) {
    if (!value) return "";
    try {
        const url = new URL(String(value), window.location.href);
        if (url.username || url.password) return "";
        if (url.protocol === "https:") return url.href;
        const local = ["", "localhost", "127.0.0.1"].includes(window.location.hostname);
        return local && (url.protocol === "http:" || url.protocol === window.location.protocol) ? url.href : "";
    } catch (e) { return ""; }
}

/* ---------- 3D TILT (cards follow the mouse, smoothed) ---------- */
function addTilt(el, max) {
    if (reduceMotion || el.dataset.tilt) return;
    el.dataset.tilt = "1";
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function loop() {
        cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
        el.style.setProperty("--rx", cx.toFixed(2) + "deg");
        el.style.setProperty("--ry", cy.toFixed(2) + "deg");
        raf = (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) ? requestAnimationFrame(loop) : 0;
    }
    el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ty = (x - 0.5) * 2 * max; tx = (0.5 - y) * 2 * max;
        el.style.setProperty("--mx", (x * 100) + "%");
        el.style.setProperty("--my", (y * 100) + "%");
        if (!raf) raf = requestAnimationFrame(loop);
    });
    el.addEventListener("mouseleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
}

/* ---------- RENDER GAME LIBRARY ---------- */
function renderGames() {
    if (!gameGrid) return;
    gameGrid.innerHTML = "";
    let list = [...games];

    if (selectedCategory !== "all") {
        list = list.filter(g => String(g.category).toLowerCase() === selectedCategory.toLowerCase());
    }

    const q = searchInput ? searchInput.value.toLowerCase().trim() : "";
    if (q) {
        list = list.filter(g =>
            String(g.title || "").toLowerCase().includes(q) ||
            String(g.description || "").toLowerCase().includes(q) ||
            String(g.category || "").toLowerCase().includes(q));
    }

    const sort = sortSelect ? sortSelect.value : "newest";
    if (sort === "az") list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    else if (sort === "oldest") list.sort((a, b) => a.order - b.order);
    else list.sort((a, b) => b.order - a.order);

    if (gameCount) gameCount.textContent = list.length;

    if (emptyState) {
        if (games.length === 0) {
            if (emptyTitle) emptyTitle.textContent = "Games coming soon!";
            if (emptyText) emptyText.textContent = "We're getting the first games ready. Check back soon.";
        } else {
            if (emptyTitle) emptyTitle.textContent = "No games found";
            if (emptyText) emptyText.textContent = "Try another search or category.";
        }
        emptyState.hidden = list.length !== 0;
    }

    list.forEach(game => {
        const card = document.createElement("div");
        card.className = "game-card";
        card.innerHTML = `
            <div class="game-card-image">
                <img src="${escapeHTML(safeUrl(game.image))}" alt="${escapeHTML(game.title)}">
            </div>
            <div class="game-card-content">
                <span class="game-category">${escapeHTML(game.category)}</span>
                <h3>${escapeHTML(game.title)}</h3>
                <p>${escapeHTML(game.description)}</p>
                <button class="primary-button" data-action="play">PLAY NOW</button>
            </div>`;

        const img = card.querySelector("img");
        if (img) img.addEventListener("error", () => { img.style.display = "none"; });

        card.querySelector('[data-action="play"]').addEventListener("click", () => openGame(game));
        addTilt(card, 9);
        gameGrid.appendChild(card);
    });
}

function filterCategory(category, button) {
    document.querySelectorAll(".category").forEach(i => i.classList.remove("active"));
    if (button) button.classList.add("active");
    selectedCategory = String(category).toLowerCase() === "all" ? "all" : String(category);
    renderGames();
}

function showHome() {
    if (gameScreen) {
        gameScreen.innerHTML = `<div class="game-placeholder"><div>🎮</div><p>Your game will appear here.</p></div>`;
    }
    if (playerPage) playerPage.hidden = true;
    if (homePage) homePage.hidden = false;
    currentGame = null;
}

function scrollToGames() {
    const s = $("games");
    if (s) s.scrollIntoView({ behavior: "smooth" });
}

function loadGameFrame(game) {
    if (!gameScreen) return;
    gameScreen.innerHTML = "";
    const link = safeUrl(game.link);
    if (!link) return;

    const frame = document.createElement("iframe");
    frame.className = "game-frame";
    frame.src = link;
    frame.title = game.title;
    frame.setAttribute("allow", "fullscreen; autoplay; gamepad");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.setAttribute("sandbox",
        "allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-presentation allow-downloads");
    frame.addEventListener("load", () => frame.focus()); // so keyboard controls work
    gameScreen.appendChild(frame);
}

function openGame(game) {
    const link = game && safeUrl(game.link);
    if (link) window.open(link, "_blank", "noopener,noreferrer");
}

function toggleFullscreen() {
    if (!gameScreen) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (gameScreen.requestFullscreen) gameScreen.requestFullscreen();
}

function restartGame() {
    if (currentGame) loadGameFrame(currentGame);
}

if (searchInput) searchInput.addEventListener("input", renderGames);
if (sortSelect) sortSelect.addEventListener("change", renderGames);

/* ---------- HERO LOGO FOLLOWS THE MOUSE IN 3D (smoothed) ---------- */
(function () {
    const art = $("heroArt");
    if (!art || reduceMotion) return;
    const logo = art.querySelector(".hero-logo");
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function loop() {
        cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
        logo.style.setProperty("--ry", cx.toFixed(2) + "deg");
        logo.style.setProperty("--rx", cy.toFixed(2) + "deg");
        raf = (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) ? requestAnimationFrame(loop) : 0;
    }
    window.addEventListener("mousemove", e => {
        tx = (e.clientX / innerWidth - 0.5) * 28;
        ty = -(e.clientY / innerHeight - 0.5) * 22;
        if (!raf) raf = requestAnimationFrame(loop);
    });
})();

/* ---------- 3D BACKGROUND: STARS FLYING TOWARD YOU ---------- */
(function () {
    const c = $("bgCanvas");
    if (!c || reduceMotion) return;
    const ctx = c.getContext("2d");
    let w, h, stars = [];
    const N = innerWidth < 700 ? 70 : 140;
    const reset = s => {
        s.x = (Math.random() - 0.5) * w * 2;
        s.y = (Math.random() - 0.5) * h * 2;
        s.z = Math.random() * w + 1;
        s.c = Math.random() < 0.7 ? "91,227,255" : "140,110,255";
    };
    function resize() {
        w = c.width = innerWidth; h = c.height = innerHeight;
        stars = Array.from({ length: N }, () => { const s = {}; reset(s); return s; });
    }
    resize();
    addEventListener("resize", resize);
    (function draw() {
        ctx.clearRect(0, 0, w, h);
        for (const s of stars) {
            s.z -= 2.2;
            if (s.z < 1) reset(s), s.z = w;
            const k = 280 / s.z, x = w / 2 + s.x * k, y = h / 2 + s.y * k, r = Math.max(0.2, (1 - s.z / w) * 2.4);
            ctx.fillStyle = "rgba(" + s.c + "," + (1 - s.z / w) * 0.9 + ")";
            ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        }
        requestAnimationFrame(draw);
    })();
})();

/* ---------- SCROLL REVEAL ---------- */
(function () {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) return items.forEach(i => i.classList.add("in"));
    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    items.forEach(i => io.observe(i));
})();

/* ---------- BUTTONS (replaces inline onclick so a strict CSP works) ---------- */
document.addEventListener("click", e => {
    const t = e.target.closest("[data-act],[data-category]");
    if (!t) return;
    if (t.dataset.category) return filterCategory(t.dataset.category, t);
    switch (t.dataset.act) {
        case "home": showHome(); break;
        case "games": scrollToGames(); break;
        case "search": { const s = $("search"); if (s) s.focus(); break; }
        case "fullscreen": toggleFullscreen(); break;
        case "restart": restartGame(); break;
    }
});

renderGames();
console.log("VAYNEX website loaded successfully!");