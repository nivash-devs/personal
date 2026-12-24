// Things the terminal can do to the page.
(() => {
  const fx = NV.fx, wait = (ms) => new Promise((r) => setTimeout(r, ms)), root = document.documentElement, undo = $("#undo");
  let restore = null;
  NV.wait = wait;
  const inView = () => $$(".ph").filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
  const lock = (e) => { if (NV.busy && !e.target.closest?.("#terminal")) e.preventDefault(); };
  addEventListener("wheel", lock, { passive: false }); addEventListener("touchmove", lock, { passive: false });
  const flash = () => { if (!NV.reduce) $("#flash").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-out" }); };
  function begin(fn) { NV.stopAll(); NV.busy = true; restore = fn; undo.hidden = false; }
  NV.begin = begin; NV.matter = matter;
  NV.stopAll = () => { const r = restore; restore = null; undo.hidden = true; if (r) { NV.busy = false; r(); } };
  undo.onclick = () => NV.stopAll();
  addEventListener("keydown", (e) => { if (e.key === "Escape" && restore) { e.preventDefault(); NV.stopAll(); } });

  // ---------- gravity and nuke: every element becomes a real physics body
  let lib; function matter() { return lib ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/matter.min.js"; s.onload = () => ok(window.Matter); s.onerror = () => { lib = null; no(new Error("physics did not load")); }; document.head.append(s); }); }
  async function physics(boom) {
    const M = await matter(), W = innerWidth, H = innerHeight, eng = M.Engine.create(), els = inView();
    let live = true, grab = null, held = null; const list = [];
    begin(() => {
      live = false; removeEventListener("pointerdown", down, true); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("click", noClick, true);
      fx.unfall(); for (const o of list) { const a = o.e.animate([{ transform: o.e.style.transform }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" }); o.e.style.transform = ""; o.e.style.zIndex = ""; a.onfinish = () => { o.e.style.transition = ""; o.e.style.position = ""; }; }
    });
    for (const e of els) {
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const b = M.Bodies.rectangle(x, y, Math.max(8, r.width), Math.max(8, r.height), { restitution: .35, friction: .4, frictionAir: .008, density: .001 });
      M.Body.setAngle(b, 0); M.Body.setAngularVelocity(b, (Math.random() - .5) * .03);
      if (boom) { const dx = x - W / 2, dy = y - H / 2, l = Math.hypot(dx, dy) + 40, f = 26 + Math.random() * 16; M.Body.setVelocity(b, { x: dx / l * f, y: dy / l * f - 12 }); M.Body.setAngularVelocity(b, (Math.random() - .5) * .35); }
      e.style.transition = "none"; if (getComputedStyle(e).position === "static") e.style.position = "relative"; e.style.zIndex = 2; list.push({ e, b, x, y });
    }
    const wall = (x, y, w, h) => M.Bodies.rectangle(x, y, w, h, { isStatic: true });
    M.Composite.add(eng.world, [...list.map((o) => o.b), wall(W / 2, H + 100, W * 4, 200), wall(-100, H / 2 - 2000, 200, H + 6000), wall(W + 100, H / 2 - 2000, 200, H + 6000), wall(W / 2, -2600, W * 4, 200)]);
    eng.gravity.y = 1.5; fx.fall = .0001; const f0 = performance.now();
    const down = (e) => { if (e.target.closest("#undo")) return; const hit = M.Query.point(list.map((o) => o.b), { x: e.clientX, y: e.clientY })[0]; if (!hit) return; held = { x: e.clientX, y: e.clientY }; grab = M.Constraint.create({ pointA: held, bodyB: hit, pointB: { x: e.clientX - hit.position.x, y: e.clientY - hit.position.y }, stiffness: .12, damping: .1, length: 0 }); M.Composite.add(eng.world, grab); };
    const move = (e) => { if (held) { held.x = e.clientX; held.y = e.clientY; } }, up = () => { if (grab) M.Composite.remove(eng.world, grab); grab = held = null; };
    const noClick = (e) => { if (e.target.closest("#page a, #page button, #nav") && !e.target.closest("#terminal")) { e.preventDefault(); e.stopPropagation(); } };
    addEventListener("pointerdown", down, true); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("click", noClick, true);
    let acc = 0, last = performance.now();
    requestAnimationFrame(function step(now) {
      if (!live) return; requestAnimationFrame(step);
      acc = Math.min(50, acc + now - last); last = now; while (acc > 8.3) { M.Engine.update(eng, 8.3); acc -= 8.3; }
      fx.fall = Math.min(1, Math.max(.0001, (now - f0) / 1100));
      for (const o of list) o.e.style.transform = `translate(${o.b.position.x - o.x}px,${o.b.position.y - o.y}px) rotate(${o.b.angle}rad)`;
    });
  }
  fx.unfall = () => { const t0 = performance.now(), s = fx.fall; (function f() { const k = Math.min(1, (performance.now() - t0) / 700); fx.fall = s * (1 - k); if (k < 1) requestAnimationFrame(f); })(); };
  NV.gravity = () => physics(false);
  NV.nuke = async () => {
    const st = $("#stage"), n = document.createElement("div"); n.className = "bignum"; st.style.background = "transparent"; st.append(n); st.hidden = false;
    for (const c of ["3", "2", "1"]) { n.textContent = c; n.animate([{ transform: "scale(1.5)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: .25 }, { transform: "scale(.7)", opacity: 0 }], 700); await wait(700); }
    st.hidden = true; st.style.background = ""; n.remove(); flash(); for (const s of [3.5, 2.5]) { fx.wave(innerWidth / 2, innerHeight / 2, s); await wait(60); }
    await physics(true);
  };

  // ---------- black hole
  const ramp = (from, to, ms) => new Promise((ok) => { const t0 = performance.now(); (function f() { const k = Math.min(1, (performance.now() - t0) / ms); fx.hole = from + (to - from) * k; k < 1 ? requestAnimationFrame(f) : ok(); })(); });
  NV.blackhole = async () => {
    const els = inView(), W = innerWidth, H = innerHeight; let on = true, anims = [];
    begin(async () => {
      on = false; root.classList.remove("cine"); flash(); fx.wave(W / 2, H / 2, 4); fx.hole = 0; fx.over = null; NV.fx.unsay();
      anims.forEach(([e, a, dx, dy]) => { a.cancel(); e.animate([{ transform: `translate(${dx}px,${dy}px) rotate(-220deg) scale(0)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 1100, easing: "cubic-bezier(.16,1,.3,1)" }); });
    });
    fx.over = { al: 1, x: 0, y: 0, size: 2 }; ramp(0, 1, 3200);
    anims = els.map((e) => {
      const r = e.getBoundingClientRect(), dx = W / 2 - r.left - r.width / 2, dy = H / 2 - r.top - r.height / 2, d = Math.hypot(dx, dy);
      return [e, e.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * .35 - dy * .45}px,${dy * .35 + dx * .45}px) rotate(120deg) scale(.6)`, opacity: 1, offset: .6 }, { transform: `translate(${dx}px,${dy}px) rotate(420deg) scale(0)`, opacity: .6 }], { duration: 1500 + d * 1.5, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" }), dx, dy];
    });
    await wait(2300); if (!on) return; root.classList.add("cine"); await wait(6500); if (on) NV.stopAll();
  };

  // ---------- write anything in dots
  NV.say = async (txt) => {
    let on = true; begin(() => { on = false; root.classList.remove("cine"); fx.unsay(); });
    root.classList.add("cine"); fx.say(txt); await wait(1500); if (on) fx.wave(innerWidth / 2, innerHeight / 2, .8);
    const off = () => { removeEventListener("pointerdown", off); if (on) NV.stopAll(); }; await wait(200); addEventListener("pointerdown", off); await wait(6500); off();
  };

  // ---------- delete the site
  NV.rm = async (print) => {
    let on = true; const els = $$(".ph, .note, #ctime"); const back = () => { on = false; root.classList.remove("cine"); els.forEach((e) => { e.style.transition = ""; e.style.opacity = ""; }); fx.over = null; };
    begin(back); const names = ["/name", "/boat", "/cube", "/gamesync", "/projects", "/bugs", "/aura", "/homework", "/this_terminal"];
    const view = inView().filter((e) => !e.closest("#terminal"));
    for (let i = 0; i < names.length && on; i++) { print("removed " + names[i]); view.splice(0, Math.ceil(view.length / (names.length - i))).forEach((e) => { e.style.transition = "opacity .15s"; e.style.opacity = 0; }); await wait(230); }
    if (!on) return; fx.over = { al: 0 }; root.classList.add("cine"); await wait(2600); if (!on) return; restore = null; undo.hidden = true; NV.busy = false;
    await NV.boot(1200); back(); fx.unsay(); print("restored from backup. don't do that again.");
  };

  // ---------- lights out, spin, invert
  let lit = true; const L = $("#lights");
  NV.lights = () => { lit = !lit; L.hidden = lit; return lit; };
  NV.tick(() => { if (lit) return; const m = NV.mouse; L.style.transform = `translate3d(${m.x < -9000 ? innerWidth / 2 : m.x}px,${m.x < -9000 ? innerHeight / 2 : m.y}px,0)`; });
  NV.roll = () => { const p = $("#page"); p.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`; p.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 1500, easing: "cubic-bezier(.6,0,.2,1)" }); };
  NV.invert = () => { const d = root.dataset; if (d.inv === undefined) d.inv = ""; else delete d.inv; NV.cube?.redraw(); };

  // ---------- phonk: written by random numbers, played live
  let ac = null, playing = 0;
  NV.audio = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
  NV.phonkOff = () => { const was = playing; if (playing) { playing.out.gain.setTargetAtTime(0, ac.currentTime, .08); clearInterval(playing.id); const o = playing.out; setTimeout(() => o.disconnect(), 700); } playing = 0; return !!was; };
  NV.kit = () => {
    const c = NV.audio(), out = c.createGain(), comp = c.createDynamicsCompressor(); out.gain.value = .34; out.connect(comp); comp.connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate * .3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const curve = new Float32Array(257).map((_, i) => Math.tanh((i - 128) / 128 * 5)), dist = c.createWaveShaper(); dist.curve = curve; const dg = c.createGain(); dg.gain.value = .5; dist.connect(dg); dg.connect(out);
    const env = (g, t, a, d) => { g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + d); };
    const bass = (t, f, d) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); env(g, t, .9, d); o.connect(g); g.connect(dist); o.start(t); o.stop(t + d); };
    const hit = (t, f, a, d) => { const s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; h.type = "highpass"; h.frequency.value = f; env(g, t, a, d); s.connect(h); h.connect(g); g.connect(out); s.start(t); s.stop(t + d); };
    const bell = (t, f, a) => { const g = c.createGain(), b = c.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f * 2; b.Q.value = 1.2; env(g, t, a, .34); for (const r of [1, 1.482]) { const o = c.createOscillator(); o.type = "square"; o.frequency.value = f * r; o.connect(b); o.start(t); o.stop(t + .36); } b.connect(g); g.connect(out); };
    return { c, out, bass, hit, bell };
  };
  NV.phonk = () => {
    NV.phonkOff(); const { c, out, bass, hit, bell } = NV.kit();
    const root = 46 + Math.random() * 10, sc = [0, 1, 3, 5, 7, 8, 10, 12], hz = (n) => root * 2 ** (n / 12), pick = (a) => a[Math.random() * a.length | 0];
    const riff = Array.from({ length: 16 }, (_, i) => i % 4 === 0 || Math.random() < .55 ? pick(sc) : null), alt = riff.map((n) => n !== null && Math.random() < .35 ? pick(sc) : n), prog = [0, 0, pick([3, 5, -4]), pick([1, -2, 7])], kick = [0, 3, 6, 10, 13].filter((s) => s === 0 || Math.random() < .75);
    const s16 = 60 / 132 / 4 * 1.0; let step = 0, next = c.currentTime + .08; const o = { out };
    o.id = setInterval(() => {
      if (next < c.currentTime - .5) next = c.currentTime + .05;
      while (next < c.currentTime + .18) {
        const i = step % 16, bar = step / 16 | 0, b = prog[bar % 4], t = next;
        if (kick.includes(i)) { bass(t, hz(b), .42); setTimeout(() => { if (playing) { fx.beat = 1; } }, Math.max(0, (t - c.currentTime) * 1000)); }
        if (i % 8 === 4) hit(t, 1400, .75, .19);
        if (bar > 0 && (i % 2 === 0 || Math.random() < .25)) hit(t, 7500, .2, .05);
        const n = (bar % 4 === 3 ? alt : riff)[i]; if (n !== null) bell(t, hz(n + b + 36), i % 4 ? .3 : .45);
        step++; next += s16;
      }
    }, 40); playing = o;
  };

  // ---------- full screen canvas for rain and the 3d game
  NV.stage = (make) => {
    NV.stopAll(); const st = $("#stage"), cv = document.createElement("canvas"), q = document.createElement("button"); q.className = "quit"; q.type = "button"; q.textContent = "quit (esc)"; q.onclick = () => NV.stopAll();
    st.append(cv, q); st.hidden = false; NV.busy = true; fx.pause = true; document.activeElement?.blur(); let live = true, off = () => {};
    restore = () => { live = false; fx.pause = false; off(); st.hidden = true; st.replaceChildren(); NV.cube?.redraw(); };
    off = make(cv, st, () => live) || off;
  };
  NV.matrix = () => NV.stage((cv, st, live) => {
    const g = cv.getContext("2d"), fs = 18; cv.style.imageRendering = "auto"; cv.width = innerWidth; cv.height = innerHeight; g.fillStyle = "#050505"; g.fillRect(0, 0, cv.width, cv.height);
    const y = Array.from({ length: Math.ceil(cv.width / fs) }, () => Math.random() * -50), v = y.map(() => .35 + Math.random() * .65), chars = "nivash01アイウエオカキクケコサシスセソ<>/=";
    let fr = 0; requestAnimationFrame(function f() {
      if (!live()) return; requestAnimationFrame(f); if (fr++ % 2) return;
      g.fillStyle = "rgba(5,5,5,.1)"; g.fillRect(0, 0, cv.width, cv.height); g.font = `${fs}px "Geist Mono", monospace`;
      y.forEach((p, i) => { g.fillStyle = Math.random() < .08 ? "#fff" : "#b5b5b5"; g.fillText(chars[Math.random() * chars.length | 0], i * fs, Math.floor(p) * fs); y[i] = p * fs > cv.height && Math.random() > .96 ? 0 : p + v[i]; });
    });
  });
})();
