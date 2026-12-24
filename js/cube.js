// A real 3x3 cube. Same keys as the full version: a s d / j k l, shift reverses.
(() => {
  const cv = document.getElementById("cubegl"), out = document.getElementById("ctime");
  const gl = cv.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) { cv.hidden = true; return; }
  const VS = `#version 300 es
  in vec3 p; in vec3 n; in vec2 uv; in float f;
  uniform mat3 uR; uniform vec3 uP; uniform float uAsp;
  out vec2 vU; out vec3 vN; flat out int vF;
  void main(){ vec3 q=uR*(p*.485)+uP; float z=7.2-q.z; gl_Position=vec4(q.x*2.6/uAsp,q.y*2.6,z*1.6667-8.,z); vU=uv; vN=uR*n; vF=int(f); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 vU; in vec3 vN; flat in int vF; uniform int uExt; uniform float uInk,uPap; out vec4 o;
  void main(){
    vec2 a=abs(vU)-vec2(.58); float d=length(max(a,0.))+min(max(a.x,a.y),0.)-.28, w=fwidth(d);
    float s=1.-smoothstep(-w,w,d), v=0., aa=fwidth(vU.x)*2.;
    if(vF==0) v=1.;
    if(vF==1) v=.45;
    if(vF==2) v=smoothstep(-.2-w,-.2+w,d);
    if(vF==3){ float g=abs(fract((vU.x+vU.y)*2.)-.5)*2.; v=smoothstep(.5-aa,.5+aa,g); }
    if(vF==4){ vec2 g=fract(vU*2.5+.5)-.5; v=1.-smoothstep(.26-aa,.26+aa,length(g)); }
    if(vF==5){ float g=max(abs(vU.x),abs(vU.y)); v=1.-smoothstep(.34-aa*.5,.34+aa*.5,g); }
    if((uExt>>vF&1)==0) s=0.;
    float l=.62+.38*max(0.,dot(normalize(vN),normalize(vec3(-.35,.6,.8))));
    float edge=mix(uPap,uInk,.1), body=mix(edge,mix(uPap,uInk,.04+v*.92),s);
    o=vec4(vec3(uInk>.5?body*l:1.-(1.-body)*(1.)-(1.-l)*.12),1.);
  }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  // faces: front back right left top bottom
  const F = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
  const vd = [];
  F.forEach(([n, u, v], f) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) vd.push(...n.map((c, i) => c + u[i] * a + v[i] * b), ...n, a, b, f); });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vd), gl.STATIC_DRAW);
  [["p", 3, 0], ["n", 3, 12], ["uv", 2, 24], ["f", 1, 32]].forEach(([k, s, o]) => { const l = gl.getAttribLocation(pr, k); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 36, o); });
  const U = {}; for (const k of ["uR", "uP", "uAsp", "uExt", "uInk", "uPap"]) U[k] = gl.getUniformLocation(pr, k);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  const app = (m, p) => [0, 1, 2].map((i) => m[i * 3] * p[0] + m[i * 3 + 1] * p[1] + m[i * 3 + 2] * p[2]);
  const rot = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 0 ? [1, 0, 0, 0, c, -s, 0, s, c] : ax === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const cubies = [];
  for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
    if (!x && !y && !z) continue;
    let ext = 0; F.forEach(([n], f) => { if (n[0] * x + n[1] * y + n[2] * z === 1) ext |= 1 << f; });
    cubies.push({ p: [x, y, z], m: [1, 0, 0, 0, 1, 0, 0, 0, 1], ext });
  }
  function solved() {
    const seen = {};
    for (const c of cubies) for (let f = 0; f < 6; f++) if (c.ext >> f & 1) { const k = app(c.m, F[f][0]).map(Math.round).join(); if (seen[k] === undefined) seen[k] = f; else if (seen[k] !== f) return false; }
    return true;
  }

  const KEYS = { a: [0, -1], j: [0, 1], s: [1, 1], k: [1, -1], d: [2, 1], l: [2, -1] };
  const q = []; let act = null, hist = [], V = mul(rot(0, .5), rot(1, -.62)), touched = false, armed = false, t0 = 0, running = false, vis = false, first = true, dirty = true, rev = false;
  const add = (k, r, d, kind) => q.push({ k, r, d, kind });
  function finish(a) {
    const Q = rot(a.ax, a.to);
    for (const c of a.grp) { c.p = app(Q, c.p).map(Math.round); c.m = mul(Q, c.m).map(Math.round); }
    if (a.kind !== "solve") { const l = hist[hist.length - 1]; if (l && l.k === a.k && l.r !== a.r) hist.pop(); else hist.push({ k: a.k, r: a.r }); }
    if (a.kind === "scr" && !q.some((m) => m.kind === "scr")) { armed = true; running = false; out.textContent = "0.0"; }
    if (solved()) {
      hist = [];
      if (running) { running = false; armed = false; out.textContent = ((performance.now() - t0) / 1000).toFixed(1); }
      if (a.kind !== "scr") { const r = cv.getBoundingClientRect(); NV.fx.wave(r.left + r.width / 2, r.top + r.height / 2, 1.6); }
    }
  }
  const api = NV.cube = {
    turn(k, r) { touched = true; if (armed && !running) { running = true; t0 = performance.now(); } add(k, r, .13, "me"); },
    scramble() { q.length = 0; let last = ""; for (let i = 0; i < 18; i++) { let k; do k = "asdjkl"[Math.random() * 6 | 0]; while (k === last); last = k; add(k, Math.random() < .5, .065, "scr"); } },
    solve() { q.length = 0; running = armed = false; setTimeout(() => { hist.slice().reverse().forEach((m) => add(m.k, !m.r, .09, "solve")); hist = []; }, 90); },
  };
  const btns = {}; document.querySelectorAll("[data-k]").forEach((b) => { btns[b.dataset.k] = b; b.addEventListener("click", (e) => api.turn(b.dataset.k, e.shiftKey || rev)); });
  const press = (k) => { const b = btns[k]; b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 130); };
  document.getElementById("scramble").onclick = api.scramble; document.getElementById("solve").onclick = api.solve;
  document.getElementById("reverse").onclick = (e) => { rev = !rev; e.currentTarget.setAttribute("aria-pressed", rev); };
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (!KEYS[k] || e.repeat || e.ctrlKey || e.metaKey || e.altKey || NV.section !== "cube" || NV.busy || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    press(k); api.turn(k, e.shiftKey);
  });
  let dr = null;
  cv.addEventListener("pointerdown", (e) => { dr = [e.clientX, e.clientY]; touched = true; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!dr) return; V = mul(mul(rot(1, (e.clientX - dr[0]) * .008), rot(0, (e.clientY - dr[1]) * .008)), V); dr = [e.clientX, e.clientY]; dirty = true; });
  const up = () => { dr = null; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; dirty = true; if (vis && first) { first = false; setTimeout(api.scramble, 500); } }, { threshold: .15 }).observe(cv);
  function size() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; gl.viewport(0, 0, cv.width, cv.height); dirty = true; }
  size(); new ResizeObserver(size).observe(cv);

  NV.tick((t, dt) => {
    if (!vis || NV.fx.pause) return;
    if (running) out.textContent = ((performance.now() - t0) / 1000).toFixed(1);
    if (!act && q.length) { const m = q.shift(), [ax, l] = KEYS[m.k]; act = { ...m, ax, t: 0, to: -l * Math.PI / 2 * (m.r ? -1 : 1), grp: cubies.filter((c) => c.p[ax] === l) }; }
    let Q = null, set = null;
    if (act) { act.t += dt / act.d; if (act.t >= 1) { finish(act); act = null; dirty = true; } else { const e = 1 - (1 - act.t) ** 3; Q = rot(act.ax, act.to * e); set = new Set(act.grp); } }
    const sway = touched || NV.reduce ? 0 : Math.sin(t * .6) * .28;
    if (!dirty && !act && touched) return; dirty = false;
    const VV = sway ? mul(V, rot(1, sway)) : V, inv = document.documentElement.dataset.inv !== undefined;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(U.uAsp, cv.width / cv.height); gl.uniform1f(U.uInk, inv ? .02 : .957); gl.uniform1f(U.uPap, inv ? .95 : .03);
    for (const c of cubies) {
      const g = set && set.has(c) ? mul(VV, Q) : VV, R = mul(g, c.m);
      gl.uniformMatrix3fv(U.uR, true, R); gl.uniform3fv(U.uP, app(g, c.p)); gl.uniform1i(U.uExt, c.ext); gl.drawArrays(gl.TRIANGLES, 0, 36);
    }
  });
  api.redraw = () => { dirty = true; };
  api.check = () => ({ solved: solved(), hist: hist.length, queue: q.length });
})();
