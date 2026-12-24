// The dots. Every shape on the page is the same set of points, moved on the GPU.
window.NV = { ticks: [], reduce: matchMedia("(prefers-reduced-motion: reduce)").matches };
NV.tick = (fn) => NV.ticks.push(fn);
NV.mouse = { x: -9999, y: -9999 };
addEventListener("pointermove", (e) => { NV.mouse.x = e.clientX; NV.mouse.y = e.clientY; }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { NV.mouse.x = NV.mouse.y = -9999; });
addEventListener("pointerup", (e) => { if (e.pointerType === "touch") NV.mouse.x = NV.mouse.y = -9999; });
(() => {
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const fn of NV.ticks) fn(now / 1000, dt);
  });
})();

NV.fx = { beat: 0, hole: 0, fall: 0, over: null, wave() {}, scene() {}, glyph() {}, say() {}, unsay() {}, build() {} };

(() => {
  const cv = document.getElementById("gl"), fx = NV.fx;
  const gl = cv.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) { document.documentElement.classList.add("no-gl"); return; }

  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? 8000 : 15000;
  let count = N, dpr = 1, W = 0, H = 0;

  const VS = `#version 300 es
  precision highp float;
  in vec3 aA; in vec3 aB; in vec4 aR;
  uniform float uMix,uT,uSc,uDpr,uBeat,uHole,uFall,uSize,uAl,uAmp;
  uniform vec2 uRes,uOff,uM1,uM2,uRot;
  uniform vec4 uW[4];
  out float vA;
  vec2 push(vec2 q, vec2 m, float R, float k){ vec2 d=q-m; float l=length(d)+.001, f=max(0.,1.-l/R); return d/l*f*f*k; }
  void main(){
    float t=clamp(uMix*1.6-aR.x*.6,0.,1.), e=t*t*(3.-2.*t);
    vec3 p=mix(aA,aB,e);
    p+=sin(3.14159*e)*.35*vec3(sin(aR.y*6.283),cos(aR.y*6.283),aR.z-.5);
    p+=uAmp*vec3(sin(uT*.7+aR.y*40.),cos(uT*.6+aR.z*40.),sin(uT*.5+aR.w*40.));
    p*=1.+uBeat*.12*aR.z;
    float cy=cos(uRot.y),sy=sin(uRot.y),cx=cos(uRot.x),sx=sin(uRot.x);
    p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy);
    p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
    float per=1./(1.-p.z*.28);
    vec2 q=uOff+p.xy*uSc*per;
    q+=push(q,uM1,150.,60.*(.5+aR.w))+push(q,uM2,190.,60.*(.5+aR.z));
    for(int i=0;i<4;i++){ vec4 w=uW[i]; if(w.w<=0.)continue; vec2 d=q-w.xy; float l=length(d)+.001, g=(l-w.z*1100.)/90.;
      q+=d/l*exp(-g*g)*w.w*exp(-w.z*1.4)*150.*(.35+aR.z); }
    float ft=clamp(uFall*1.5-aR.x*.5,0.,1.);
    q.y=mix(q.y,-uRes.y*.5+3.+aR.w*aR.w*aR.w*70.,ft*ft);
    if(uHole>0.){
      float k=min(1.,uRes.x/900.), h=smoothstep(0.,1.,clamp(uHole*1.7-aR.x*.7,0.,1.)), a, r; vec2 c;
      if(aR.w<.34){ r=(118.+pow(aR.z,3.)*60.)*k; a=aR.y*6.283+uT*1.4; c=vec2(cos(a),sin(a))*r; }
      else { r=(135.+pow(aR.z,1.7)*400.)*k; a=aR.y*6.283+uT*420.*k/r; c=vec2(cos(a)*r,sin(a)*r*.16);
        c=vec2(c.x*.97-c.y*.24,c.x*.24+c.y*.97); if(length(c)<112.*k&&sin(a)>0.) c*=0.+118.*k/max(length(c),1.); }
      float s=(1.-h)*3.5; vec2 z=mix(q,c,h); q=vec2(z.x*cos(s*h)-z.y*sin(s*h),z.x*sin(s*h)+z.y*cos(s*h));
    }
    gl_Position=vec4(q/(uRes*.5),0.,1.);
    gl_PointSize=max(1.,uSize*uDpr*per*(.6+.8*aR.z)*(1.+uBeat*.8));
    vA=uAl*(.5+.5*aR.w)*clamp(.8+p.z*.55,.2,1.);
  }`;
  const FS = `#version 300 es
  precision mediump float; in float vA; uniform vec3 uInk; out vec4 o;
  void main(){ o=vec4(uInk*vA,vA); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {};
  for (const n of ["uMix", "uT", "uSc", "uDpr", "uBeat", "uHole", "uFall", "uSize", "uAl", "uAmp", "uRes", "uOff", "uM1", "uM2", "uRot", "uW", "uInk"]) U[n] = gl.getUniformLocation(pr, n);

  const A = new Float32Array(N * 3), R = new Float32Array(N * 4); let B = new Float32Array(N * 3);
  for (let i = 0; i < R.length; i++) R[i] = Math.random();
  const buf = (name, data, size) => { const b = gl.createBuffer(), l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b; };

  // ---------- shapes
  const S = {};
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function fromCanvas(c, depth, loose = 0.03) {
    const w = c.width, h = c.height, d = c.getContext("2d").getImageData(0, 0, w, h).data;
    let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) on++;
    const want = N * (1 - loose), step = Math.max(1, Math.sqrt(on / want)), pts = [];
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) if (d[((y | 0) * w + (x | 0)) * 4 + 3] > 128) pts.push([x, y]);
    shuffle(pts);
    const out = new Float32Array(N * 3), u = w / 2;
    for (let i = 0; i < N; i++) {
      const p = pts.length ? pts[i % pts.length] : [w / 2, h / 2], far = Math.random() < loose;
      out[i * 3] = (p[0] - w / 2) / u + (far ? (Math.random() - .5) * .5 : 0);
      out[i * 3 + 1] = -(p[1] - h / 2) / u + (far ? (Math.random() - .5) * .5 : 0);
      out[i * 3 + 2] = (Math.random() - .5) * 2 * depth;
    }
    return out;
  }
  function draw(fn, depth = 0.09) {
    const c = document.createElement("canvas"); c.width = c.height = 600;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = g.strokeStyle = "#fff"; g.lineJoin = g.lineCap = "round"; g.lineWidth = 26;
    const k = {
      g, poly: (p, cut) => { g.globalCompositeOperation = cut ? "destination-out" : "source-over"; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); },
      line: (p, w, cut) => { g.globalCompositeOperation = cut ? "destination-out" : "source-over"; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); },
      box: (x, y, w, h, r, cut) => { g.globalCompositeOperation = cut ? "destination-out" : "source-over"; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
      disc: (x, y, r, cut) => { g.globalCompositeOperation = cut ? "destination-out" : "source-over"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
      arrow: (x, y, s, flip) => { const f = flip ? -1 : 1; k.poly([[0, 0], [0, 17], [4.6, 13], [7.6, 20], [10.8, 18.6], [7.8, 11.8], [13.4, 11.8]].map((q) => [x + q[0] * s * f, y + q[1] * s])); },
    };
    fn(k); return fromCanvas(c, depth);
  }
  function textShape(str, loose) {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    const font = "900 300px Geist, 'Helvetica Neue', Arial, sans-serif";
    g.font = font; const w = Math.min(4000, Math.ceil(g.measureText(str).width) + 40);
    c.width = w; c.height = 420;
    g.font = font; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(str, w / 2, 300, w - 10);
    const o = fromCanvas(c, 0.03, loose); o.aspect = w / 420; return o;
  }
  function solid(test) {
    const o = new Float32Array(N * 3); let i = 0;
    while (i < N) {
      const u = Math.random() * 2 - 1, v = Math.random() * 2 - 1, f = Math.random() * 6 | 0;
      if (!test(u, v, f)) continue;
      const s = f % 2 ? 1 : -1, p = f < 2 ? [s, u, v] : f < 4 ? [u, s, v] : [u, v, s];
      o.set([p[0] * .58, p[1] * .58, p[2] * .58], i * 3); i++;
    }
    return o;
  }
  const pips = [[[0, 0]], [[-.5, -.5], [.5, .5]], [[-.5, -.5], [0, 0], [.5, .5]], [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5]], [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5], [0, 0]], [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5], [-.5, 0], [.5, 0]]];

  const MAKE = {
    dust: () => { const o = new Float32Array(N * 3); for (let i = 0; i < N; i++) o.set([(Math.random() - .5) * 3.6, (Math.random() - .5) * 2.6, (Math.random() - .5) * 2.4], i * 3); return o; },
    name: () => textShape("nivash", 0.015),
    boat: () => draw((k) => {
      k.poly([[300, 70], [168, 340], [432, 340]]); k.poly([[30, 262], [168, 352], [432, 352], [570, 262], [452, 462], [148, 462]]);
      k.line([[300, 70], [300, 340]], 9, 1); k.line([[150, 346], [450, 346]], 9, 1); k.line([[300, 352], [214, 462]], 9, 1); k.line([[300, 352], [386, 462]], 9, 1);
      for (let r = 0; r < 3; r++) { const p = []; for (let x = 10 + r * 40; x <= 590 - r * 40; x += 8) p.push([x, 498 + r * 34 + Math.sin(x / 26 + r) * 9]); k.line(p, 8); }
    }),
    cursors: () => draw((k) => { k.arrow(325, 150, 17); k.arrow(275, 150, 17, 1); }, .06),
    gamesync: () => draw((k) => {
      k.box(40, 90, 330, 250, 22); k.box(62, 128, 286, 190, 8, 1); k.box(230, 270, 330, 250, 22); k.box(212, 252, 366, 286, 30, 1); k.box(230, 270, 330, 250, 22); k.box(252, 308, 286, 190, 8, 1);
      k.box(110, 170, 74, 74, 4); k.box(300, 350, 74, 74, 4); k.arrow(176, 236, 5.5); k.arrow(366, 416, 5.5);
    }),
    trader: () => draw((k) => { [[70, 420, 90], [160, 350, 130], [250, 390, 80], [340, 260, 150], [430, 190, 120], [520, 90, 150]].forEach(([x, y, h], i) => { k.line([[x, y - 46], [x, y + h + 46]], 8); k.box(x - 28, y, 56, h, 4); if (i === 2) k.box(x - 17, y + 11, 34, h - 22, 2, 1); }); }),
    cube: () => solid((u, v) => { const a = Math.abs(((u + 1) * 1.5) % 1 - .5), b = Math.abs(((v + 1) * 1.5) % 1 - .5); return a < .43 && b < .43; }),
    rail: () => draw((k) => {
      k.box(130, 50, 340, 400, 80); k.box(168, 110, 264, 150, 26, 1); k.line([[300, 110], [300, 260]], 14); k.disc(200, 350, 32, 1); k.disc(400, 350, 32, 1); k.box(262, 338, 76, 24, 8, 1);
      k.line([[210, 470], [120, 570]], 22); k.line([[390, 470], [480, 570]], 22); k.line([[186, 500], [414, 500]], 16); k.line([[150, 545], [450, 545]], 16);
    }),
    pin: () => draw((k) => { k.disc(300, 210, 160); k.poly([[158, 284], [442, 284], [300, 520]]); k.disc(300, 210, 66, 1); k.g.globalCompositeOperation = "source-over"; k.g.lineWidth = 12; for (const r of [90, 170]) { k.g.beginPath(); k.g.ellipse(300, 528, r, r * .24, 0, 0, 7); k.g.stroke(); } }),
    trophy: () => draw((k) => {
      k.g.lineWidth = 26; k.g.beginPath(); k.g.arc(170, 170, 74, 1.2, 4.9); k.g.stroke(); k.g.beginPath(); k.g.arc(430, 170, 74, -1.76, 1.94); k.g.stroke();
      k.poly([[160, 70], [440, 70], [424, 230], [360, 330], [330, 344], [330, 420], [270, 420], [270, 344], [240, 330], [176, 230]]); k.box(210, 420, 180, 40, 8); k.box(170, 470, 260, 60, 10); k.line([[300, 130], [300, 260]], 26, 1); k.line([[268, 156], [300, 130]], 24, 1);
    }),
    swap: () => draw((k) => { k.line([[90, 300], [90, 190], [430, 190]], 46); k.poly([[410, 90], [560, 190], [410, 290]]); k.line([[510, 300], [510, 410], [170, 410]], 46); k.poly([[190, 310], [40, 410], [190, 510]]); }),
    now: () => textShape("...", .01),
    beat: () => draw((k) => {
      k.box(120, 10, 360, 580, 34); k.disc(300, 400, 150, 1); k.disc(300, 400, 128); k.disc(300, 400, 92, 1); k.disc(300, 400, 48);
      k.disc(300, 140, 84, 1); k.disc(300, 140, 64); k.disc(300, 140, 34, 1);
    }, .07),
    guess: () => draw((k) => { k.box(40, 80, 520, 440, 34); k.box(66, 150, 468, 344, 14, 1); k.g.globalCompositeOperation = "source-over"; k.g.font = "900 330px Geist, Arial"; k.g.textAlign = "center"; k.g.fillText("?", 300, 440); }),
    die: () => solid((u, v, f) => (Math.abs(u) < .93 && Math.abs(v) < .93) && !pips[f].some((p) => (u - p[0]) ** 2 + (v - p[1]) ** 2 < .035)),
  };
  const get = (n) => S[n] || (S[n] = MAKE[n]());

  // ---------- morphing
  let mix = 1, dur = 1.3;
  const ba = buf("aA", A, 3), bb = buf("aB", B, 3); buf("aR", R, 4);
  function morph(shape, d = 1.3) {
    for (let i = 0; i < N; i++) {
      const r = i * 4, t = Math.max(0, Math.min(1, mix * 1.6 - R[r] * .6)), e = t * t * (3 - 2 * t), s = Math.sin(Math.PI * e) * .35, a = R[r + 1] * 6.283, j = i * 3;
      A[j] += (B[j] - A[j]) * e + s * Math.sin(a); A[j + 1] += (B[j + 1] - A[j + 1]) * e + s * Math.cos(a); A[j + 2] += (B[j + 2] - A[j + 2]) * e + s * (R[r + 2] - .5);
    }
    B = shape; mix = 0; dur = NV.reduce ? 0.01 : d;
    gl.bindBuffer(gl.ARRAY_BUFFER, ba); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A);
    gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B);
  }
  const cur = { x: 0, y: 0, sc: 500, al: 0, rx: 0, ry: 0, size: 2.4 };
  let scene = null, glyph = "gamesync", sect = null, said = null, spin = 0;
  const flat = { dust: 1, name: 1 };

  function target(t) {
    const m = W < 860, min = Math.min(W, H);
    if (said) { const w = Math.min(W * .45, H * .36 * said.aspect); return { x: 0, y: 0, sc: w, al: 1, rx: -NV.mouse.ny * .12, ry: NV.mouse.nx * .22, size: 2.6 }; }
    if (fx.over) return { ...cur, ...fx.over };
    const r = sect ? sect.getBoundingClientRect() : { top: 0, height: H }, drift = Math.max(-H, Math.min(H, (r.top + r.height / 2 - H / 2))) * -.45;
    if (scene === "name") return { x: 0, y: H * (m ? .06 : .03) - (r.top) * .55, sc: W * (m ? .47 : .455), al: 1, rx: -NV.mouse.ny * .1, ry: NV.mouse.nx * .16, size: m ? 1.8 : 2.5 };
    if (scene === "boat") return { x: m ? 0 : W * .24, y: (m ? H * .2 : 0) + drift + Math.sin(t * 1.1) * 10, sc: min * (m ? .42 : .43), al: 1, rx: Math.sin(t * .9) * .1, ry: Math.sin(t * .5) * .5, size: 2.3 };
    if (scene === "cursors") return { x: 0, y: H * .17 + drift, sc: min * .36, al: 1, rx: 0, ry: Math.sin(t * .6) * .45, size: 2.1 };
    const spot = (scene === "now" || scene === "beat") && sect.querySelector(".spot");
    if (spot) {
      const b = spot.getBoundingClientRect(), o = { x: b.left + b.width / 2 - W / 2, y: H / 2 - b.top - b.height / 2, al: 1 };
      if (scene === "now") return { ...o, sc: Math.min(b.width / 2, b.height * get("now").aspect), rx: -NV.mouse.ny * .1, ry: NV.mouse.nx * .16, size: m ? 1.7 : 2.3 };
      return { ...o, sc: b.height / 2, rx: 0, ry: -.35 + Math.sin(t * .6) * .3, size: m ? 1.4 : 1.9 };
    }
    if (scene === "work") return { x: m ? W * .12 : W * .27, y: 0, sc: min * (m ? .44 : .38), al: m ? .17 : 1, rx: glyph === "cube" || glyph === "die" ? .5 : 0, ry: glyph === "cube" || glyph === "die" ? t * .7 : Math.sin(t * .8) * .6, size: 2.2 };
    return { x: 0, y: 0, sc: W * .5, al: m ? .13 : .24, rx: 0, ry: Math.sin(t * .05) * .3, size: 1.7 };
  }

  fx.scene = (name, el) => {
    sect = el; if (name === scene) return; scene = name;
    if (!said && !fx.over) morph(get(name === "work" ? glyph : name), 1.35);
  };
  fx.glyph = (g) => { if (g === glyph || !MAKE[g]) return; glyph = g; if (scene === "work" && !said && !fx.over) morph(get(g), .75); };
  fx.now = (str) => { S.now = textShape(str, .01); if (scene === "now" && !said && !fx.over) morph(S.now, 1.3); };
  fx.say = (str) => { said = textShape(str, .01); morph(said, 1.4); };
  fx.unsay = () => { said = null; fx.over = null; morph(get(scene === "work" ? glyph : scene || "name"), 1.4); };
  fx.toDust = () => morph(get("dust"), 1);
  const waves = [];
  fx.wave = (x, y, s = 1) => { waves.unshift({ x: x - W / 2, y: H / 2 - y, a: 0, s }); waves.length = Math.min(4, waves.length); };

  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, fx.low ? 1 : 1.5);
    cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
  }
  size(); addEventListener("resize", size);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  { const d = get("dust"); A.set(d); B = d; morph(d, .01); mix = 1; }

  // If the machine can't keep up, draw fewer dots.
  let slow = 0, seen = 0;
  const wa = new Float32Array(16); let m1x = 9999, m1y = 9999, m2x = 9999, m2y = 9999;
  NV.mouse.nx = NV.mouse.ny = 0;
  NV.tick((t, dt) => {
    if (fx.pause) return;
    seen++; if (seen > 120) { slow = slow * .97 + (dt > .026 ? .03 : 0); if (slow > .6 && count > 3000) { count = Math.round(count * .6); fx.low = true; size(); slow = 0; seen = 0; } }
    const mo = NV.mouse, off = mo.x < -9000, mx = off ? 9999 : mo.x - W / 2, my = off ? 9999 : H / 2 - mo.y;
    if (off || m1x > 9000) { m1x = m2x = mx; m1y = m2y = my; } else { const a = 1 - Math.exp(-dt * 18), b = 1 - Math.exp(-dt * 5); m1x += (mx - m1x) * a; m1y += (my - m1y) * a; m2x += (mx - m2x) * b; m2y += (my - m2y) * b; }
    const kk = 1 - Math.exp(-dt * 3), nx = off ? 0 : mx / W * 2, ny = off ? 0 : my / H * 2; mo.nx += (nx - mo.nx) * kk; mo.ny += (ny - mo.ny) * kk;
    const T = target(t), k = 1 - Math.exp(-dt * 6);
    for (const p in T) cur[p] += (T[p] - cur[p]) * (p === "ry" && Math.abs(T[p] - cur[p]) > 6 ? 1 : k);
    mix = Math.min(1, mix + dt / dur); fx.beat *= Math.exp(-dt * 7);
    wa.fill(0); waves.forEach((w, i) => { w.a += dt; wa.set([w.x, w.y, w.a, w.a > 3 ? 0 : w.s], i * 4); });
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uMix, mix); gl.uniform1f(U.uT, NV.reduce ? 0 : t % 1000); gl.uniform1f(U.uSc, cur.sc); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uBeat, fx.beat);
    gl.uniform1f(U.uHole, fx.hole); gl.uniform1f(U.uFall, fx.fall); gl.uniform1f(U.uSize, cur.size * (count < N ? 1.25 : 1)); gl.uniform1f(U.uAl, cur.al);
    gl.uniform1f(U.uAmp, scene === "dust" && !said ? .02 : .0022);
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uOff, cur.x, cur.y); gl.uniform2f(U.uM1, m1x, m1y); gl.uniform2f(U.uM2, m2x, m2y); gl.uniform2f(U.uRot, cur.rx, cur.ry);
    gl.uniform4fv(U.uW, wa); const c = document.documentElement.dataset.inv === undefined ? .957 : .02; gl.uniform3f(U.uInk, c, c, c);
    gl.drawArrays(gl.POINTS, 0, count);
  });
  fx.info = () => `${count} dots`;
})();
