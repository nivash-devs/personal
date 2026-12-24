const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
NV.touch = matchMedia("(hover: none)").matches;
NV.ink = () => document.documentElement.dataset.inv === undefined ? ["#f4f4f4", "#050505", "#8f8f8f"] : ["#050505", "#fff", "#5a5a5a"];
NV.store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

NV.projects = [
  { n: "gamesync", g: "gamesync", d: "build the same godot game with your friends, live.", u: "https://github.com/nivash-devs/gamesync" },
  { n: "terminal trader", g: "trader", d: "start with $1, trade fake stocks, try to hit $1,000,000 without going broke.", u: "https://nivash-devs.github.io/bloomberg.terminal-game/" },
  { n: "keyboard cube", g: "cube", d: "the full version of the cube above, with a real solver.", u: "https://nivash-devs.github.io/rubix-cube/" },
  { n: "railassist", g: "rail", d: "a chatbot that helps elderly and disabled train passengers in india get the help they need.", u: "https://railassist.in" },
  { n: "hackfinder", g: "pin", d: "type your city, see the hackathons and game jams near you.", u: "https://nivash-devs.github.io/HackFinder/" },
  { n: "compfinder", g: "trophy", d: "competitions you can actually enter at your age.", u: "https://github.com/nivash-devs/comp-finder" },
  { n: "afterlimit", g: "swap", d: "switch between claude code and codex mid-task without explaining everything again.", u: "https://nivash-devs.github.io/afterlimit/" },
  { n: "guess bro", g: "guess", d: "a number guessing game written in bash.", u: "https://github.com/nivash-devs/bashed" },
  { n: "game roller", g: "die", d: "asks \"can i make this?\" and rolls a random app.", u: "https://nivash-devs.github.io/game-roller/" },
];

// ---------- loading
NV.boot = (ms = 900) => new Promise((res) => {
  const b = $("#boot"), c = $("#count"); b.style.transition = "none"; b.classList.remove("done"); b.offsetWidth; b.style.transition = "";
  const t0 = performance.now(), ready = document.fonts.load("900 100px Geist").catch(() => {});
  (function f() {
    const k = Math.min(1, (performance.now() - t0) / ms); c.textContent = Math.round(100 * (1 - (1 - k) ** 3));
    if (k < 1) return requestAnimationFrame(f);
    Promise.race([ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { b.classList.add("done"); NV.live = true; res(); });
  })();
});
const again = (() => { try { const s = sessionStorage.getItem("nv"); sessionStorage.setItem("nv", 1); return s; } catch { return null; } })();
NV.boot(NV.reduce || again ? 150 : 900);

// ---------- which section are we in
const secs = $$("[data-scene]"); let nextCheck = 0;
NV.tick((t) => {
  if (!NV.live || t < nextCheck) return; nextCheck = t + .08;
  const mid = innerHeight / 2, s = secs.find((x) => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (!s) return; NV.section = s.id; NV.fx.scene(s.dataset.scene, s);
  if (s.id === "work" && (NV.touch || innerWidth < 860)) {
    let best = 1e9, g = null; for (const r of rows) { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid); if (d < best) { best = d; g = r.dataset.g; } } NV.fx.glyph(g);
  }
});

// ---------- work list
for (const p of NV.projects) {
  const li = document.createElement("li"), a = document.createElement("a"), h = document.createElement("h3"), d = document.createElement("p");
  a.className = "row ph"; a.href = p.u; a.dataset.g = p.g; h.textContent = p.n; d.textContent = p.d; a.append(h, d); li.append(a); $("#list").append(li);
  a.addEventListener("pointerenter", () => NV.fx.glyph(p.g)); a.addEventListener("focus", () => NV.fx.glyph(p.g));
}
const rows = $$(".row");

// ---------- small stuff
$("#top").addEventListener("click", (e) => { NV.fx.wave(e.clientX, e.clientY, 1.5); });
if (NV.touch) $("#hint").textContent = "tap to blow it up.";
$$("section h2, .about p, .split p").forEach((e) => e.classList.add("rv"));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
$$(".rv").forEach((e) => io.observe(e));
{
  const words = ["games", "tools", "apps", "in public", "at night", "things that break"], el = $("#word"); let w = 0, i = 5, del = true;
  if (!NV.reduce) setTimeout(function tick() {
    const f = words[w]; let wait = del ? 40 : 85;
    if (!del && i === f.length) { del = true; wait = 1500; } else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 250; } else i += del ? -1 : 1;
    el.textContent = words[w].slice(0, i); setTimeout(tick, wait);
  }, 2600);
}
{
  const dot = $("#dot"); let x = 0, y = 0, on = false;
  if (!NV.touch) NV.tick((t, dt) => {
    const m = NV.mouse; if (m.x < -9000) { if (on) { on = false; dot.style.opacity = 0; } return; }
    if (!on) { on = true; x = m.x; y = m.y; dot.style.opacity = 1; }
    const k = 1 - Math.exp(-dt * 16); x += (m.x - x) * k; y += (m.y - y) * k; dot.style.transform = `translate3d(${x}px,${y}px,0)`;
  });
}
const clock = () => { $("#clock").textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }) + " in india"; };
clock(); setInterval(clock, 10000);

// ---------- gamesync demo: two screens, 90ms apart
{
  const sa = $("#sa"), sb = $("#sb"), aMe = $("#aMe"), aFr = $("#aFr"), aT = $("#aFrTag"), bMe = $("#bMe"), bFr = $("#bFr"), bT = $("#bMeTag"), ca = $("#ca"), cb = $("#cb");
  const me = { x: .2, y: .35 }, fr = { x: .7, y: .55, tx: .75, ty: .4, w: 0 }; let vis = false, drag = null, idle = 0; const log = [];
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(sa);
  aMe.addEventListener("pointerdown", (e) => { const r = aMe.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; aMe.setPointerCapture(e.pointerId); e.preventDefault(); });
  aMe.addEventListener("pointermove", (e) => { if (!drag) return; const r = sa.getBoundingClientRect(); me.x = Math.max(0, Math.min(1, (e.clientX - r.left - drag.dx) / (r.width - 58))); me.y = Math.max(0, Math.min(1, (e.clientY - r.top - drag.dy) / (r.height - 58))); });
  const end = () => { if (drag) { drag = null; idle = -5; } }; aMe.addEventListener("pointerup", end); aMe.addEventListener("pointercancel", end);
  const put = (el, st, p, dy = 0) => { el.style.transform = `translate(${p.x * (st.clientWidth - 58)}px,${p.y * (st.clientHeight - 58) + dy}px)`; };
  NV.tick((t, dt) => {
    if (!vis || NV.fx.pause) return;
    if (!drag) { idle += dt; if (idle > 0) { const k = 1 - Math.exp(-dt * 2); me.x += (.3 + Math.sin(t * .9) * .26 - me.x) * k; me.y += (.5 + Math.cos(t * 1.3) * .4 - me.y) * k; } }
    fr.w -= dt; if (fr.w < 0) { fr.w = 1 + Math.random() * 1.8; fr.tx = .3 + Math.random() * .68; fr.ty = Math.random(); }
    const k = 1 - Math.exp(-dt * 5); fr.x += (fr.tx - fr.x) * k; fr.y += (fr.ty - fr.y) * k;
    log.push({ t, me: { ...me }, fr: { ...fr } }); while (log.length > 1 && t - log[0].t > .09) log.shift(); const o = log[0];
    put(aMe, sa, me); put(bFr, sb, fr); put(bMe, sb, o.me); put(aFr, sa, o.fr); put(bT, sb, o.me, o.me.y > .75 ? -26 : 62); put(aT, sa, o.fr, o.fr.y > .75 ? -26 : 62);
  });
  const src = "func _process(delta):\n\tposition.x += speed * delta\n\tif touching_bug():\n\t\tblame(\"friend\")"; let n = 0, mine = false;
  const mirror = () => setTimeout(() => { cb.textContent = ca.value + "|"; cb.scrollTop = ca.scrollTop; }, 90);
  ca.addEventListener("focus", () => { if (!mine) { mine = true; ca.value = src; mirror(); } }); ca.addEventListener("input", mirror);
  if (NV.reduce) { ca.value = src; mirror(); } else setInterval(() => { if (mine || !vis) return; n = n > src.length + 60 ? 0 : n + 1; if (n <= src.length) { ca.value = src.slice(0, n); mirror(); } }, 55);
}

// ---------- dodge the bugs
{
  const cv = $("#game"), g = cv.getContext("2d"), BUG = ["10000001", "01011010", "00111100", "11111111", "00111100", "11111111", "00111100", "10100101"], CUP = ["01010100", "00101010", "00000000", "11111100", "11111111", "11111101", "11111111", "01111000"];
  let W, H, vis = false, st = "idle", px = 0, tx = 0, en = [], bits = [], pops = [], t = 0, sp = 0, cup = 8, slow = 0, shake = 0, score = 0, best = +NV.store.get("nv_best2") || 0, held = {}, trail = [];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); px = tx = W / 2; };
  size(); new ResizeObserver(size).observe(cv);
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (!vis && st === "play") die(); }, { threshold: .2 }).observe(cv);
  const spr = (b, x, y, s) => { const u = s / 8; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] === "1") g.fillRect(x - s / 2 + c * u, y - s / 2 + r * u, u + .5, u + .5); };
  const burst = (x, y, n, v) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = Math.random() * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, l: .5 + Math.random() * .7 }); } };
  function start() { st = "play"; en = []; bits = []; pops = []; t = sp = slow = score = 0; cup = 7; cv.classList.add("on"); }
  function die() { st = "over"; shake = NV.reduce ? 0 : .5; burst(px, H - 70, 90, 520); score = Math.floor(score); if (score > best) { best = score; NV.store.set("nv_best2", best); } cv.classList.remove("on"); }
  const at = (e) => { tx = e.clientX - cv.getBoundingClientRect().left; };
  cv.addEventListener("pointermove", at); cv.addEventListener("click", (e) => { at(e); if (st !== "play") start(); });
  addEventListener("keydown", (e) => { if (NV.section !== "play" || NV.busy || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (/^(arrowleft|arrowright|a|d)$/.test(k)) held[k] = 1; if ((k === " " || k === "enter") && st !== "play") { e.preventDefault(); start(); } });
  addEventListener("keyup", (e) => { delete held[e.key.toLowerCase()]; });
  NV.tick((now, dt) => {
    if (!vis || NV.fx.pause) return;
    const [ink, , dim] = NV.ink(), P = 30, py = H - 70, w = slow > 0 ? .4 : 1, d = dt * w; slow -= dt;
    if (held.arrowleft || held.a) tx -= 900 * dt; if (held.arrowright || held.d) tx += 900 * dt;
    tx = Math.max(P, Math.min(W - P, tx)); px += (tx - px) * (1 - Math.exp(-dt * 18));
    if (st === "play") {
      t += d; score += d * 10; sp -= d;
      if (sp <= 0) { const s = 26 + Math.random() * 36; en.push({ x: s + Math.random() * (W - 2 * s), y: -s, s, v: 170 + Math.random() * 150 + Math.min(t * 7, 420), w: Math.random() * 6, a: Math.random() < Math.min(.5, t / 60) ? 60 : 12 }); sp = Math.max(.09, .5 - t * .009) * 1100 / Math.max(500, W); }
      cup -= d; if (cup <= 0) { cup = 11; en.push({ x: 40 + Math.random() * (W - 80), y: -30, s: 34, v: 200, w: 0, a: 0, cup: 1 }); }
    }
    for (const b of en) {
      b.y += b.v * d; b.w += d * 4; b.X = b.x + Math.sin(b.w) * b.a;
      if (st === "play" && !b.hit) {
        const dx = Math.abs(b.X - px), dy = Math.abs(b.y - py), r = b.s * .4 + P * .42;
        if (dx < r && dy < r) { if (b.cup) { b.hit = 1; b.y = 1e4; slow = 4; pops.push({ x: px, y: py - 40, s: "coffee. everything slows down.", l: 1.4 }); burst(px, py, 20, 220); } else die(); }
        else if (!b.cup && !b.near && dy < r && dx < r + 20) { b.near = 1; score += 25; pops.push({ x: px, y: py - 40, s: "close! +25", l: .8 }); }
      }
    }
    en = en.filter((b) => b.y < H + 80);
    g.clearRect(0, 0, W, H); g.save(); if (shake > 0) { shake -= dt; g.translate((Math.random() - .5) * shake * 40, (Math.random() - .5) * shake * 40); }
    g.fillStyle = dim; g.globalAlpha = .35; for (let i = 0; i < 50; i++) g.fillRect((i * 197.3) % W, ((i * 91.7) + now * (14 + i % 5 * 9) * w) % H, 2, 2); g.globalAlpha = 1;
    g.fillStyle = ink; for (const b of en) spr(b.cup ? CUP : BUG, b.X, b.y, b.s);
    trail.unshift(px); trail.length = 12;
    if (st !== "over") { trail.forEach((x, i) => { g.globalAlpha = (1 - i / 12) * .16; g.fillRect(x - P / 2, py - P / 2 + i * 3, P, P); }); g.globalAlpha = 1; g.fillRect(px - P / 2, py - P / 2, P, P); g.fillStyle = NV.ink()[1]; const l = Math.max(-4, Math.min(4, (tx - px) * .06)); g.fillRect(px - 8 + l, py - 5, 5, 8); g.fillRect(px + 3 + l, py - 5, 5, 8); g.fillStyle = ink; }
    for (const b of bits) { b.l -= dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H - 4) { b.y = H - 4; b.vy *= -.4; } g.globalAlpha = Math.max(0, Math.min(1, b.l * 2)); g.fillRect(b.x, b.y, 5, 5); } bits = bits.filter((b) => b.l > 0);
    g.textAlign = "center"; g.font = "600 17px Geist, sans-serif"; for (const p of pops) { p.l -= dt; p.y -= 40 * dt; g.globalAlpha = Math.max(0, Math.min(1, p.l * 2)); g.fillText(p.s, p.x, p.y); } pops = pops.filter((p) => p.l > 0); g.globalAlpha = 1;
    g.restore(); g.fillStyle = ink;
    const pad = Math.max(W * .05, 18);
    if (st === "play") { g.font = "900 64px Doto, monospace"; g.textAlign = "left"; g.fillText(Math.floor(score), pad, 130); }
    else {
      const fs = Math.min(W * .115, 170); g.textAlign = "center"; g.font = `800 ${fs}px Geist, sans-serif`; if ("letterSpacing" in g) g.letterSpacing = -fs * .055 + "px";
      g.fillText(st === "idle" ? "dodge the bugs." : score + ".", W / 2, H * .47); if ("letterSpacing" in g) g.letterSpacing = "0px";
      g.font = "400 18px Geist, sans-serif"; g.fillStyle = dim; g.fillText(st === "idle" ? (NV.touch ? "tap to play, then drag" : "click to play. mouse or arrow keys.") : "the bugs got you. click to go again.", W / 2, H * .47 + 46);
    }
    if (best) { g.font = "500 16px Geist, sans-serif"; g.fillStyle = dim; g.textAlign = "right"; g.fillText("best " + best, W - pad, 120); }
  });
}
