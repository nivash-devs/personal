// The beat maker. The whole beat fits in the link, so there is no server.
(() => {
  const ROOT = 49, hz = (n) => ROOT * 2 ** (n / 12);
  const ROWS = [
    ["bell 4", (k, t) => k.bell(t, hz(46), .4)], ["bell 3", (k, t) => k.bell(t, hz(43), .4)], ["bell 2", (k, t) => k.bell(t, hz(39), .4)], ["bell 1", (k, t) => k.bell(t, hz(36), .45)],
    ["hat", (k, t) => k.hit(t, 7500, .2, .05)], ["snare", (k, t) => k.hit(t, 1400, .75, .19)], ["808", (k, t) => k.bass(t, ROOT, .42)],
  ];
  const SNARE = 5, KICK = 6, FIRST = "0020.0100.1002.8410.aaab.0808.9220.132";
  const pads = $("#pads"), play = $("#bplay"), bpm = $("#bpm"), num = $("#bnum"), pill = $("#bstop"), say = $("#bsay"), sect = $("#beat");
  let on = ROWS.map(() => Array(16).fill(false)), cells = ROWS.map(() => []), playing = null, lit = -1, seen = false;

  // ---------- the grid, two halves so it can stack on a phone
  for (const h of [0, 1]) {
    const half = document.createElement("div"); half.className = "half ph";
    ROWS.forEach(([name], r) => {
      const l = document.createElement("span"); l.className = "lab"; l.textContent = name; half.append(l);
      for (let s = h * 8; s < h * 8 + 8; s++) {
        const b = document.createElement("button"); b.type = "button"; b.className = "pad" + (s % 4 ? "" : " one"); b.dataset.r = r; b.dataset.s = s; b.tabIndex = r || s ? -1 : 0;
        b.setAttribute("aria-label", `${name}, step ${s + 1}`); cells[r][s] = b; half.append(b);
      }
    });
    pads.append(half);
  }
  const paint = () => ROWS.forEach((_, r) => cells[r].forEach((b, s) => b.setAttribute("aria-pressed", on[r][s])));
  const code = () => on.map((row) => row.reduce((n, v, s) => n | (v ? 32768 >> s : 0), 0).toString(16).padStart(4, "0")).join(".") + "." + bpm.value;
  function load(str) {
    if (!/^([0-9a-f]{4}\.){7}\d{2,3}$/.test(str || "")) return false;
    const p = str.split("."), v = +p.pop(); on = p.map((h) => Array.from({ length: 16 }, (_, s) => !!(parseInt(h, 16) & 32768 >> s)));
    bpm.value = v; num.textContent = bpm.value; paint(); return true;
  }
  const save = () => NV.store.set("nv_beat", code());
  function set(r, s, v) {
    if (on[r][s] === v) return; on[r][s] = v; cells[r][s].setAttribute("aria-pressed", v); save();
    if (v && !playing) { const k = one(); ROWS[r][1](k, k.c.currentTime + .01); if (r === KICK) NV.fx.beat = 1; }
  }
  let solo = null; const one = () => { solo ||= NV.kit(); NV.audio(); return solo; };

  // ---------- press and drag to paint
  let brush = null, px = 0, py = 0;
  const cell = (x, y) => { const b = document.elementFromPoint(x, y)?.closest?.(".pad"); return b && [+b.dataset.r, +b.dataset.s]; };
  pads.addEventListener("pointerdown", (e) => { if (NV.busy || e.button) return; const c = cell(e.clientX, e.clientY); if (!c) return; px = e.clientX; py = e.clientY; brush = !on[c[0]][c[1]]; set(...c, brush); e.target.releasePointerCapture?.(e.pointerId); });
  pads.addEventListener("pointermove", (e) => { if (brush === null) return; const dx = e.clientX - px, dy = e.clientY - py, n = Math.ceil(Math.hypot(dx, dy) / 12); for (let i = 1; i <= n; i++) { const c = cell(px + dx * i / n, py + dy * i / n); if (c) set(...c, brush); } px = e.clientX; py = e.clientY; });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { brush = null; });
  pads.addEventListener("click", (e) => { const b = e.target.closest(".pad"); if (b && !e.detail && !NV.busy) set(+b.dataset.r, +b.dataset.s, !on[b.dataset.r][b.dataset.s]); });
  pads.addEventListener("keydown", (e) => {
    const b = e.target.closest(".pad"), d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!b || !d) return;
    e.preventDefault(); const n = cells[(+b.dataset.r + d[0] + ROWS.length) % ROWS.length][(+b.dataset.s + d[1] + 16) % 16]; b.tabIndex = -1; n.tabIndex = 0; n.focus();
  });

  // ---------- playing
  const show = () => { play.textContent = playing ? "stop" : "play"; play.setAttribute("aria-pressed", !!playing); pill.hidden = !playing || seen; };
  const light = (s) => { if (lit >= 0) cells.forEach((r) => r[lit].classList.remove("hit")); lit = s; if (s >= 0) cells.forEach((r) => r[s].classList.add("hit")); };
  function stop() {
    if (!playing) return false; const { k, id } = playing; clearInterval(id); k.out.gain.setTargetAtTime(0, k.c.currentTime, .04); setTimeout(() => k.out.disconnect(), 400);
    playing = null; light(-1); show(); return true;
  }
  function start() {
    NV.phonkOff(); const k = NV.kit(), q = []; let step = 0, next = k.c.currentTime + .08;
    const fill = () => {
      if (next < k.c.currentTime - .3) next = k.c.currentTime + .05;
      while (next < k.c.currentTime + .18) { const s = step++ % 16, t = next; ROWS.forEach(([, hit], r) => { if (on[r][s]) hit(k, t); }); q.push([t, s]); next += 15 / bpm.value; }
    };
    playing = { k, q, id: setInterval(fill, 40) }; fill(); show();
  }
  const off = NV.phonkOff; NV.phonkOff = () => { const a = stop(); return off() || a; };
  NV.tick(() => {
    if (!playing) return; const { k, q } = playing, now = k.c.currentTime - (k.c.outputLatency || 0);
    while (q.length && q[0][0] <= now) {
      const s = q.shift()[1]; light(s); if (on[KICK][s]) NV.fx.beat = 1;
      if (on[SNARE][s] && !NV.reduce) { const r = $("#beat .spot").getBoundingClientRect(); seen ? NV.fx.wave(r.left + r.width / 2, r.top + r.height / 2, .5) : NV.fx.wave(innerWidth / 2, innerHeight / 2, .5); }
    }
  });
  play.onclick = () => playing ? stop() : start(); pill.onclick = stop;
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; show(); }, { threshold: .15 }).observe(sect);
  addEventListener("keydown", (e) => { if (e.key === " " && NV.section === "beat" && !NV.busy && !e.target.closest?.("button,a,input,textarea")) { e.preventDefault(); play.onclick(); } });

  // ---------- buttons
  bpm.oninput = () => { num.textContent = bpm.value; save(); };
  $("#bclear").onclick = () => { on = ROWS.map(() => Array(16).fill(false)); paint(); save(); };
  $("#brand").onclick = () => {
    const p = (f) => Array.from({ length: 16 }, (_, s) => Math.random() < f(s)), bells = [0, 1, 2, 3].map(() => Array(16).fill(false));
    for (let s = 0; s < 16; s++) if (Math.random() < (s % 4 ? .38 : .8)) bells[s ? Math.random() * 4 | 0 : 3][s] = true;
    on = [...bells, p((s) => s % 2 ? .22 : .95), p((s) => s % 8 === 4 ? 1 : s === 15 ? .3 : 0), p((s) => s ? [3, 6, 10, 13].includes(s) ? .7 : .05 : 1)]; paint(); save(); if (!playing) start();
  };
  $("#bsend").onclick = async (e) => {
    const b = e.currentTarget, url = location.origin + location.pathname + "#b=" + code(), done = (s) => { b.textContent = s; setTimeout(() => { b.textContent = "send it to someone"; }, 1800); };
    if (NV.touch && navigator.share) { try { await navigator.share({ url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); done("link copied"); } catch { prompt("copy this link", url); }
  };
  const fromLink = () => { const m = /^#b=(.+)$/.exec(location.hash); if (!m || !load(m[1])) return false; stop(); say.textContent = "someone made you this one. press play, then change it."; sect.scrollIntoView({ behavior: "instant" }); return true; };
  addEventListener("hashchange", fromLink);
  if (!fromLink()) load(NV.store.get("nv_beat")) || load(FIRST);
  show();
})();
