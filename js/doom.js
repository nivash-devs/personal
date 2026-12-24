// A tiny first person shooter. Every pixel is either black or white (ordered dithering).
NV.doom = () => NV.stage((cv, st, live) => {
  const MAP = [
    "####################",
    "#........#.........#",
    "#..##....#...###...#",
    "#..#.........#.....#",
    "#..#..####...#..#..#",
    "#.....#..#......#..#",
    "####.....#..#####..#",
    "#........#.........#",
    "#..#..#..#####..####",
    "#..#..#............#",
    "#..####...##..##...#",
    "#.........#....#...#",
    "#..##..#..#.......##",
    "#...#..#..##..##...#",
    "#...#..............#",
    "####################"];
  const solid = (x, y) => MAP[y | 0]?.[x | 0] !== ".";
  const BUG = [
    "...#........#...", "....#......#....", "....########....", "...##########...", "..##..####..##..", "..#....##....#..", "..##..####..##..", ".##############.",
    "#.############.#", "#.##.##..##.##.#", "..############..", ".#.##########.#.", "#...########...#", "#..#...##...#..#", "...#........#...", "..##........##.."];
  const GUN = ["......####......", "......####......", "......#..#......", ".....##..##.....", ".....#....#.....", ".....#.##.#.....", "....##.##.##....", "....#......#....", "...##......##...", "...#..####..#...", "..##..#..#..##..", "..#...####...#..", ".##..........##.", ".#............#."];
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((v) => (v + .5) / 64);
  const g = cv.getContext("2d"); let W, H, img, px, zb, lum;
  const size = () => { H = 200; W = Math.max(120, Math.min(460, Math.round(H * innerWidth / innerHeight))); if (innerWidth < innerHeight) { W = 200; H = Math.round(W * innerHeight / innerWidth); } cv.width = W; cv.height = H; img = g.createImageData(W, H); px = new Uint32Array(img.data.buffer); lum = new Float32Array(W * H); zb = new Float32Array(W); };
  size(); addEventListener("resize", size);
  const hud = document.createElement("div"); hud.className = "hud"; const hl = document.createElement("span"), hr = document.createElement("span"); hud.append(hl, hr); st.append(hud);
  const msg = document.createElement("div"); msg.className = "msg"; const mt = document.createElement("b"), ms = document.createElement("span"); msg.append(mt, ms); st.append(msg);
  let P, bugs, hp, t, state = "menu", cool, flash, hurt, bob, keys = {};
  const show = (a, b) => { mt.textContent = a; ms.textContent = b; msg.hidden = false; };
  show("not doom.", NV.touch ? "9 bugs. drag left side to move, right side to aim, tap to shoot. tap to start." : "9 bugs in the build. wasd to move, mouse or arrows to aim, click or space to shoot. click to start.");
  function start() {
    P = { x: 1.6, y: 1.6, a: .6 }; hp = 100; t = cool = flash = hurt = bob = 0; state = "play"; msg.hidden = true; bugs = [];
    const free = []; MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === "." && Math.hypot(x - 1, y - 1) > 5.5) free.push([x + .5, y + .5]); }));
    while (bugs.length < 9) { const [x, y] = free.splice(Math.random() * free.length | 0, 1)[0]; bugs.push({ x, y, hp: 2, hit: 0, w: Math.random() * 9, awake: false }); }
  }
  const noise = (f, d, v) => { try { const c = NV.audio(), b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), k = b.getChannelData(0); for (let i = 0; i < k.length; i++) k[i] = (Math.random() * 2 - 1) * (1 - i / k.length) ** 3; const s = c.createBufferSource(), l = c.createBiquadFilter(), o = c.createGain(); l.type = "lowpass"; l.frequency.value = f; o.gain.value = v; s.buffer = b; s.connect(l); l.connect(o); o.connect(c.destination); s.start(); } catch {} };
  const sees = (b) => { const d = Math.hypot(b.x - P.x, b.y - P.y), n = Math.ceil(d * 6); for (let i = 1; i < n; i++) if (solid(P.x + (b.x - P.x) * i / n, P.y + (b.y - P.y) * i / n)) return false; return true; };
  function fire() {
    if (state !== "play" || cool > 0) return; cool = .28; flash = .09; noise(1500, .22, .35);
    let best = null, bd = 99; for (const b of bugs) { const dx = b.x - P.x, dy = b.y - P.y, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - P.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < Math.atan2(.38, d) && d < bd && sees(b)) { best = b; bd = d; } }
    if (best) { best.hp--; best.hit = .15; best.awake = true; if (best.hp <= 0) { bugs = bugs.filter((b) => b !== best); noise(500, .5, .5); if (!bugs.length) { state = "end"; const s = +t.toFixed(1), o = +NV.store.get("nv_doom") || 1e9; if (s < o) NV.store.set("nv_doom", s); show("0 bugs. ship it.", `${s}s${s < o ? ", new best" : ", best " + o + "s"}. click to play again.`); document.exitPointerLock?.(); } } }
  }
  const act = () => { if (state !== "play") { start(); if (!NV.touch) { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}); } catch {} } } else { if (!NV.touch && document.pointerLockElement !== cv) { try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch {} } fire(); } };
  const kd = (e) => { const k = e.key.toLowerCase(); if (/^(w|a|s|d|arrow.*| |enter)$/.test(k)) { e.preventDefault(); keys[k] = 1; if ((k === " " || k === "enter") && !e.repeat) state === "play" ? fire() : start(); } };
  const ku = (e) => { delete keys[e.key.toLowerCase()]; }, mm = (e) => { if (document.pointerLockElement === cv && P) P.a += e.movementX * .0024; };
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("mousemove", mm);
  const tch = {}, mv = { x: 0, y: 0 };
  const pd = (e) => { if (e.target.closest(".quit")) return; if (e.pointerType !== "touch") return act(); tch[e.pointerId] = { x: e.clientX, y: e.clientY, lx: e.clientX, l: e.clientX < innerWidth / 2, t: performance.now(), m: 0 }; };
  const pm = (e) => { const o = tch[e.pointerId]; if (!o) return; o.m += Math.abs(e.clientX - o.lx); if (o.l) { mv.x = Math.max(-1, Math.min(1, (e.clientX - o.x) / 50)); mv.y = Math.max(-1, Math.min(1, (o.y - e.clientY) / 50)); } else if (P) P.a += (e.clientX - o.lx) * .007; o.lx = e.clientX; };
  const pu = (e) => { const o = tch[e.pointerId]; if (!o) return; delete tch[e.pointerId]; if (o.l) mv.x = mv.y = 0; if (o.m < 10 && performance.now() - o.t < 280) act(); };
  st.addEventListener("pointerdown", pd); st.addEventListener("pointermove", pm); st.addEventListener("pointerup", pu); st.addEventListener("pointercancel", pu);
  const go = (o, dx, dy, r) => { if (!solid(o.x + dx + Math.sign(dx) * r, o.y + r * .8) && !solid(o.x + dx + Math.sign(dx) * r, o.y - r * .8)) o.x += dx; if (!solid(o.x + r * .8, o.y + dy + Math.sign(dy) * r) && !solid(o.x - r * .8, o.y + dy + Math.sign(dy) * r)) o.y += dy; };
  start(); state = "menu"; msg.hidden = false;

  function update(dt) {
    t += dt; cool -= dt; flash -= dt; hurt -= dt;
    P.a += ((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * 2.6 * dt;
    const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + mv.y, s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + mv.x, l = Math.max(1, Math.hypot(f, s)), v = 3.1 * dt / l, c = Math.cos(P.a), n = Math.sin(P.a);
    go(P, (c * f - n * s) * v, (n * f + c * s) * v, .22); if (f || s) bob += dt * 10;
    for (const b of bugs) {
      b.w += dt * 9; b.hit -= dt; const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy); if (!b.awake && d < 8 && sees(b)) b.awake = true;
      if (!b.awake) continue; if (d > .75) { const q = (1.35 + Math.min(1, t / 60)) * dt, w = Math.sin(b.w * .3) * .6; go(b, (dx / d - dy / d * w) * q, (dy / d + dx / d * w) * q, .2); }
      else { hp -= 26 * dt; hurt = .12; if (hp <= 0) { state = "end"; show("the bugs won.", `${bugs.length} left. click to try again.`); document.exitPointerLock?.(); return; } }
    }
  }
  function render() {
    const c = Math.cos(P.a), s = Math.sin(P.a), plane = .62 * Math.min(1.25, W / H / 1.6), hz = H / 2 + Math.sin(bob) * 1.5, lit = flash > 0 ? 1.9 : 1;
    for (let y = 0; y < H; y++) { const d = Math.abs(y - hz) / (H / 2), v = y > hz ? d * d * .55 * lit : d * d * .13; const o = y * W; for (let x = 0; x < W; x++) lum[o + x] = v; }
    for (let x = 0; x < W; x++) {
      const k = 2 * x / W - 1, rx = c - s * plane * k, ry = s + c * plane * k; let mx = P.x | 0, my = P.y | 0;
      const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry), sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1; let ex = (rx < 0 ? P.x - mx : mx + 1 - P.x) * ddx, ey = (ry < 0 ? P.y - my : my + 1 - P.y) * ddy, side = 0;
      for (let i = 0; i < 40; i++) { if (ex < ey) { ex += ddx; mx += sx; side = 0; } else { ey += ddy; my += sy; side = 1; } if (solid(mx + .5, my + .5)) break; }
      const d = Math.max(.05, side ? ey - ddy : ex - ddx); zb[x] = d; const h = H / d, u = (side ? P.x + d * rx : P.y + d * ry) % 1, y0 = Math.max(0, Math.ceil(hz - h / 2)), y1 = Math.min(H, Math.ceil(hz + h / 2));
      const fog = Math.min(1.1, 2.1 / (d + 1)) * (side ? .68 : 1) * lit;
      for (let y = y0; y < y1; y++) { const v = (y - hz + h / 2) / h, row = v * 6 | 0, bu = (u * 3 + (row & 1) * .5) % 1, bv = v * 6 % 1; lum[y * W + x] = (bu < .07 || bv < .12 ? .1 : .62 + ((mx * 7 + my * 13 + row * 5 + (u * 3 + (row & 1) * .5 | 0) * 3) % 5) * .07) * fog; }
    }
    for (const b of [...bugs].sort((a, z) => Math.hypot(z.x - P.x, z.y - P.y) - Math.hypot(a.x - P.x, a.y - P.y))) {
      const dx = b.x - P.x, dy = b.y - P.y, z = dx * c + dy * s; if (z < .2) continue; const X = (-dx * s + dy * c) / plane, sx = W / 2 * (1 + X / z), h = H / z * .72, foot = hz + H / z / 2 - Math.abs(Math.sin(b.w)) * h * .08, L = sx - h / 2, T = foot - h;
      for (let x = Math.max(0, L | 0); x < Math.min(W, L + h); x++) { if (zb[x] < z) continue; const u = (x - L) / h * 16 | 0; for (let y = Math.max(0, T | 0); y < Math.min(H, foot); y++) { const v = (y - T) / h * 16 | 0; if (BUG[v]?.[v > 11 && Math.sin(b.w) > 0 ? 15 - u : u] === "#") lum[y * W + x] = b.hit > 0 ? .02 : 1.1; else if (BUG[v]?.[u - 1] === "#" || BUG[v]?.[u + 1] === "#") lum[y * W + x] = 0; } }
    }
    const gs = Math.max(3, H / 46 | 0), gx = (W - 16 * gs) / 2 + Math.sin(bob * .5) * 3 | 0, gy = H - 13 * gs + Math.abs(Math.cos(bob * .5)) * 3 + (cool > .14 ? 6 : 0) | 0;
    for (let y = gy; y < H; y++) for (let x = gx; x < gx + 16 * gs; x++) { const r = GUN[(y - gy) / gs | 0]; if (!r) continue; const u = (x - gx) / gs | 0, a = r.indexOf("#"), z = r.lastIndexOf("#"); if (u >= a && u <= z) lum[y * W + x] = r[u] === "#" ? 1.1 : .16; }
    if (flash > 0) { const fx = W / 2 | 0; for (let y = -16; y < 16; y++) for (let x = -16; x < 16; x++) { const d = Math.hypot(x, y) * (1 + .5 * Math.sin(Math.atan2(y, x) * 7)); if (d < 13 && gy + y - 5 >= 0 && gy + y - 5 < H) lum[(gy + y - 5) * W + fx + x] = 1.2; } }
    const m = W / 2 | 0, n = H / 2 | 0; for (const [x, y] of [[-3, 0], [-2, 0], [2, 0], [3, 0], [0, -3], [0, -2], [0, 2], [0, 3]]) lum[(n + y) * W + m + x] = lum[(n + y) * W + m + x] > .5 ? 0 : 1.1;
    const inv = hurt > 0 && !NV.reduce; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const e = inv ? Math.max(Math.abs(x / W - .5), Math.abs(y / H - .5)) > .43 : false; px[i] = (e ? .5 : lum[i]) > BAYER[(y & 7) << 3 | x & 7] ? 0xfff4f4f4 : 0xff050505; }
    g.putImageData(img, 0, 0);
  }
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    if (!live()) return; requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (state === "play") update(dt); else if (state === "menu") P.a += dt * .15; render();
    hl.textContent = state === "menu" ? "" : "hp " + Math.max(0, Math.ceil(hp)); hr.textContent = state === "menu" ? "" : bugs.length + (bugs.length === 1 ? " bug" : " bugs");
  });
  NV.doomState = () => ({ state, bugs: bugs.length, hp, P: { ...P } });
  return () => { document.exitPointerLock?.(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("mousemove", mm); removeEventListener("resize", size); st.removeEventListener("pointerdown", pd); st.removeEventListener("pointermove", pm); st.removeEventListener("pointerup", pu); st.removeEventListener("pointercancel", pu); };
});
