// Drive through the page. Every letter becomes its own physics body, in page coordinates, and the page scrolls with the car.
(() => {
  const root = document.documentElement, page = $("#page"), cv = $("#road"), g = cv.getContext("2d"), hud = $("#wrecked");
  const CAR = ["..kwwwwwwwwwwk..", ".wwwwwwwwwwwwww.", "wwwwkkwwwwwkkwww", "wwwkkkwwwwwkkkwy", "wwwkkkwwwwwkkkww", "wwwkkkwwwwwkkkww", "wwwkkkwwwwwkkkwy", "wwwwkkwwwwwkkwww", ".wwwwwwwwwwwwww.", "..kwwwwwwwwwwk.."];
  const L = 74, T = 44, KEYS = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right", " ": "slide" };
  let busy = false;

  // Copies of the text, one element per letter or word, sitting exactly where the real ones are.
  function shatter(box) {
    const out = [], hide = new Set(), sy = scrollY, r = document.createRange();
    const put = (node, a, b, host, cs) => {
      const s = node.data.slice(a, b); if (!s.trim()) return; r.setStart(node, a); r.setEnd(node, b);
      const q = r.getBoundingClientRect(); if (!q.width || !q.height) return;
      const e = document.createElement("span"); e.textContent = s; e.style.cssText = `left:${q.left}px;top:${q.top + sy}px;height:${q.height}px;line-height:${q.height}px;font:${cs.font};line-height:${q.height}px;letter-spacing:${cs.letterSpacing};color:${cs.color}`;
      box.append(e); out.push({ e, x: q.left + q.width / 2, y: q.top + sy + q.height / 2, w: q.width * .9, h: q.height * (b - a === 1 ? .62 : .7) }); hide.add(host);
    };
    for (const host of $$("#page :is(h2, h3, p, time, .lab)")) {
      if (host.closest(".win, #terminal, .hero")) continue; const cs = getComputedStyle(host), big = /H[23]/.test(host.tagName), w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      for (let n; n = w.nextNode();) { if (big) for (let i = 0; i < n.length; i++) put(n, i, i + 1, host, cs); else for (const m of n.data.matchAll(/\S+/g)) put(n, m.index, m.index + m[0].length, host, cs); }
    }
    return [out, hide];
  }

  NV.drive = async () => {
    if (busy) return; busy = true; let M; try { M = await NV.matter(); } finally { busy = false; }
    $$(".rv").forEach((e) => e.classList.add("in", "still")); page.offsetWidth;
    const { Engine, Composite, Bodies, Body } = M, W = root.clientWidth, H = innerHeight, D = page.offsetHeight, x0 = W / 2, y0 = scrollY + H * .72;
    const box = document.createElement("div"); box.id = "wreck"; box.setAttribute("aria-hidden", "true"); page.append(box);
    const [parts, hidden] = shatter(box), eng = Engine.create({ enableSleeping: true }), sy = scrollY; eng.gravity.y = 0;
    for (const e of $$("#page :is(.key, .btn, .win, .pad, .speed, #cubegl, #ctime, #terminal, #chips button, .hero .ph, footer span, #clip)")) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const k = e.id === "cubegl" ? .55 : 1;
      e.style.transition = "none"; if (getComputedStyle(e).position === "static") e.style.position = "relative";
      parts.push({ e, own: true, x: r.left + r.width / 2, y: r.top + sy + r.height / 2, w: r.width * k, h: r.height * k });
    }
    hidden.forEach((e) => { e.style.visibility = "hidden"; });
    for (const o of parts) {
      o.b = Bodies.rectangle(o.x, o.y, Math.max(6, o.w), Math.max(6, o.h), { frictionAir: .045, friction: .1, restitution: .45, density: .001 * Math.min(1, 5000 / (o.w * o.h)), isSleeping: true, sleepThreshold: 40 });
    }
    const car = Bodies.rectangle(x0, y0, L, T, { density: .012, frictionAir: 0, friction: .05, restitution: .2, sleepThreshold: Infinity }); Body.setAngle(car, -Math.PI / 2);
    const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true });
    Composite.add(eng.world, [car, wall(W / 2, -100, W * 2, 200), wall(W / 2, D + 100, W * 2, 200), wall(-100, D / 2, 200, D + 800), wall(W + 100, D / 2, 200, D + 800)]);

    const held = {}, skid = [], bits = []; let live = true, aim = null, cam = scrollY, acc = 0, hits = 0, moved = false, dpr = 1, wave = 0, done = false;
    dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; cv.hidden = false; hud.hidden = false; root.classList.add("driving"); document.activeElement?.blur();
    const tell = (s) => { hud.textContent = s; }; tell(NV.touch ? "hold where you want to go" : "arrows or wasd. space to drift.");
    const kd = (e) => { const k = KEYS[e.key.toLowerCase()]; if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); held[k] = 1; }, ku = (e) => { const k = KEYS[e.key.toLowerCase()]; if (k) held[k] = 0; };
    const pd = (e) => { aim = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); }, pm = (e) => { if (aim) { aim.x = e.clientX; aim.y = e.clientY; } }, pu = () => { aim = null; }, blur = () => { for (const k in held) held[k] = 0; aim = null; };
    addEventListener("keydown", kd, true); addEventListener("keyup", ku, true); cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu); addEventListener("blur", blur);
    const width = innerWidth, rs = () => { if (innerWidth !== width) NV.stopAll(); }; addEventListener("resize", rs);

    NV.begin(() => {
      live = false; root.classList.remove("driving"); cv.hidden = hud.hidden = true; NV.mouse.x = NV.mouse.y = -9999;
      removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); removeEventListener("blur", blur); removeEventListener("resize", rs);
      cv.removeEventListener("pointerdown", pd); cv.removeEventListener("pointermove", pm); cv.removeEventListener("pointerup", pu); cv.removeEventListener("pointercancel", pu);
      const ms = NV.reduce ? 1 : 900;
      for (const o of parts) { const t = o.e.style.transform; o.e.style.transform = ""; if (t) o.e.animate([{ transform: t }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.16,1,.3,1)" }); }
      setTimeout(() => { hidden.forEach((e) => { e.style.visibility = ""; }); box.remove(); for (const o of parts) if (o.own) { o.e.style.position = ""; o.e.style.transition = ""; } $$(".still").forEach((e) => e.classList.remove("still")); }, ms);
    });

    function drive() {
      const v = Body.getVelocity(car), c = Math.cos(car.angle), s = Math.sin(car.angle); let f = v.x * c + v.y * s, l = -v.x * s + v.y * c, gas = (held.up ? 1 : 0) - (held.down ? .7 : 0), turn = (held.right ? 1 : 0) - (held.left ? 1 : 0), slide = !!held.slide;
      if (aim) { const dx = aim.x - car.position.x, dy = aim.y + cam - car.position.y; if (Math.hypot(dx, dy) > 40) { let a = Math.atan2(dy, dx) - car.angle; a = Math.atan2(Math.sin(a), Math.cos(a)); turn = Math.max(-1, Math.min(1, a * 2.2)); gas = Math.abs(a) > 1.9 ? .45 : 1; slide = Math.abs(a) > 1.1; } }
      if (gas || turn) moved = true;
      f += gas * .3; f *= slide ? .985 : .978; l *= slide ? .97 : .86; f = Math.max(-8, Math.min(15, f));
      Body.setVelocity(car, { x: f * c - l * s, y: f * s + l * c });
      const w = Body.getAngularVelocity(car), want = turn * (slide ? .092 : .068) * Math.max(-1, Math.min(1, f / 3.5)); Body.setAngularVelocity(car, w + (want - w) * .22);
      if (Math.abs(l) > 1.3 || (slide && Math.abs(f) > 3)) for (const k of [-1, 1]) skid.push([car.position.x - c * L * .32 - s * k * T * .36, car.position.y - s * L * .32 + c * k * T * .36]);
      if (skid.length > 1400) skid.splice(0, skid.length - 1400);
    }
    M.Events.on(eng, "collisionStart", (ev) => {
      for (const { bodyA: a, bodyB: b, collision: k } of ev.pairs) {
        const o = a === car ? b : b === car ? a : null; if (!o || o.isStatic) continue; const sp = Math.hypot(car.velocity.x, car.velocity.y) * 2, p = k.supports[0] || o.position; if (sp < 3) continue;
        for (let i = 0; i < Math.min(7, sp / 2); i++) { const an = Math.random() * 6.3, q = Math.random() * sp * 30; bits.push({ x: p.x, y: p.y, vx: Math.cos(an) * q + car.velocity.x * 60, vy: Math.sin(an) * q + car.velocity.y * 60, l: .3 + Math.random() * .4 }); }
        if (sp > 7 && performance.now() - wave > 260) { wave = performance.now(); NV.fx.wave(p.x, p.y - cam, .7); }
      }
    });
    const inWorld = new Set(); let last = performance.now(), cull = 0;
    requestAnimationFrame(function step(now) {
      if (!live) return; requestAnimationFrame(step); const dt = Math.min(50, now - last); last = now;
      if (cull++ % 8 === 0) for (const o of parts) { const near = Math.abs(o.b.position.y - car.position.y) < H * 1.1 + o.h / 2; if (near && !inWorld.has(o)) { inWorld.add(o); Composite.add(eng.world, o.b); } else if (!near && inWorld.has(o)) { inWorld.delete(o); Composite.remove(eng.world, o.b); } }
      acc += dt; while (acc >= 8.333) { drive(); Engine.update(eng, 8.333); acc -= 8.333; }
      const p = car.position, v = Body.getVelocity(car); if (p.x < -60 || p.x > W + 60 || p.y < -60 || p.y > D + 60) Body.setPosition(car, { x: Math.max(60, Math.min(W - 60, p.x)), y: Math.max(60, Math.min(D - 60, p.y)) });
      const to = Math.max(0, Math.min(D - H, p.y - H / 2 + v.y * 16)); if (moved) { cam += (to - cam) * (1 - Math.exp(-dt / 170)); scrollTo({ top: cam, behavior: "instant" }); }
      for (const o of inWorld) {
        const dx = o.b.position.x - o.x, dy = o.b.position.y - o.y; if (o.b.isSleeping && !o.moved) continue; if (!dx && !dy && !o.b.angle) continue;
        if (!o.moved && Math.abs(dx) + Math.abs(dy) > 10) { o.moved = true; hits++; const pc = Math.floor(hits / parts.length * 100); tell(`wrecked ${pc}%`); if (hits === parts.length && !done) { done = true; tell("100%. nothing left."); NV.fx.wave(W / 2, H / 2, 4); } }
        o.e.style.transform = `translate(${dx}px,${dy}px) rotate(${o.b.angle}rad)`;
      }
      NV.mouse.x = p.x; NV.mouse.y = p.y - cam; paint(dt / 1000, p);
    });
    function paint(dt, p) {
      const [ink, bg, dim] = NV.ink(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.fillStyle = dim; skid.forEach(([x, y], i) => { const Y = y - cam; if (Y < -9 || Y > H + 9) return; g.globalAlpha = .5 * Math.min(1, i / 300 + .1); g.fillRect(x - 2.5, Y - 2.5, 5, 5); });
      g.fillStyle = ink; for (const b of bits) { b.l -= dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.max(0, Math.min(1, b.l * 3)); g.fillRect(b.x - 2, b.y - cam - 2, 4, 4); } for (let i = bits.length; i--;) if (bits[i].l <= 0) bits.splice(i, 1);
      g.globalAlpha = 1; g.translate(p.x, p.y - cam); g.rotate(car.angle); const u = L / 16, h = T / 10;
      CAR.forEach((row, y) => [...row].forEach((c, x) => { if (c === ".") return; g.fillStyle = c === "k" ? bg : c === "y" ? dim : ink; g.fillRect(-L / 2 + x * u, -T / 2 + y * h, u + .4, h + .4); }));
      g.strokeStyle = bg; g.lineWidth = 2; g.strokeRect(-L / 2 - 1, -T / 2 - 1, L + 2, T + 2);
    }
  };
  for (const b of $$("[data-drive]")) b.addEventListener("click", (e) => { e.stopPropagation(); NV.drive().catch(() => {}); });
})();
