// Your camera, or a photo, as 3D dots. The picture never leaves this page.
(() => {
  const cv = $("#clip"), gl = cv.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }), sect = $("#you"), say = $("#ysay"), go = $("#ycam"), rec = $("#yrec"), file = $("#yfile");
  if (!gl) { sect.hidden = true; return; }
  const W = 720, H = 1280, C = 116, R = Math.round(C * H / W), N = C * R; cv.width = W; cv.height = H;
  const VS = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uPic; uniform vec2 uCrop,uRot,uLev,uHit; uniform float uT,uBoom,uFlip,uIn; out float vA;
  float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
  void main(){
    int i=gl_VertexID; vec2 c=(vec2(float(i%${C}),float(i/${C}))+.5)/vec2(${C}.,${R}.);
    vec2 uv=(c-.5)*uCrop+.5; if(uFlip>.5) uv.x=1.-uv.x;
    float l=dot(texture(uPic,uv).rgb,vec3(.3,.59,.11)); l=pow(clamp((l-uLev.x)/max(.08,uLev.y-uLev.x),0.,1.),1.35);
    float a=h(float(i)),b=h(float(i)+7.),d=h(float(i)+19.);
    vec3 p=vec3((c.x-.5)*2.*${(W / H).toFixed(4)},(.5-c.y)*2.,(l-.4)*.42);
    vec2 away=p.xy-uHit; float f=exp(-dot(away,away)*1.1);
    p+=uBoom*vec3(normalize(away+.001)*(.35+a*1.5)*f+vec2(a-.5,b-.5)*.9,(d-.35)*2.2*(.3+f));
    p+=(1.-uIn)*vec3(a-.5,b-.5,d-.5)*3.;
    float cy=cos(uRot.y),sy=sin(uRot.y),cx=cos(uRot.x),sx=sin(uRot.x);
    p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
    float k=1./max(.25,1.-p.z*.42); gl_Position=vec4(p.x*${(H / W).toFixed(4)}*k*.97,p.y*k*.97,0.,1.);
    gl_PointSize=(1.2+l*3.7)*k*(1.+uBoom*.5); vA=clamp(.12+l*.95,0.,1.);
  }`;
  const FS = `#version 300 es
  precision mediump float; in float vA; out vec4 o; void main(){ o=vec4(vec3(.957)*vA,1.); }`;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
  gl.linkProgram(pr); gl.useProgram(pr); const U = {}; for (const n of ["uCrop", "uRot", "uLev", "uHit", "uT", "uBoom", "uFlip", "uIn"]) U[n] = gl.getUniformLocation(pr, n);
  gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.clearColor(.0196, .0196, .0196, 1);

  // before the camera is on, a face made of shapes
  const face = document.createElement("canvas"); face.width = 360; face.height = 640; const fg = face.getContext("2d");
  const drawFace = (t) => {
    fg.fillStyle = "#000"; fg.fillRect(0, 0, 360, 640); const x = 180 + Math.sin(t * .8) * 12, y = 270 + Math.sin(t * 1.3) * 7, blink = t % 3.7 < .13 ? .08 : 1, ball = (cx, cy, r, w, hh, c = "255,255,255", a = 1) => { fg.save(); fg.translate(cx, cy); fg.scale(w, hh); const q = fg.createRadialGradient(-r * .25, -r * .3, r * .1, 0, 0, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.75, `rgba(${c},${a * .55})`); q.addColorStop(1, `rgba(${c},0)`); fg.fillStyle = q; fg.fillRect(-r, -r, r * 2, r * 2); fg.restore(); };
    ball(180, 640, 200, 1, .95); ball(x, y + 130, 62, 1, 1.4); ball(x, y, 140, .92, 1.18); fg.fillStyle = "#000"; for (const s of [-1, 1]) { fg.beginPath(); fg.ellipse(x + s * 46, y - 12, 17, 21 * blink, 0, 0, 7); fg.fill(); }
    fg.strokeStyle = "#000"; fg.lineWidth = 13; fg.lineCap = "round"; fg.beginPath(); fg.arc(x, y + 34, 48, .35, 2.8); fg.stroke();
  };

  const tiny = document.createElement("canvas"); tiny.width = tiny.height = 24; const tg = tiny.getContext("2d", { willReadFrequently: true });
  let src = face, kind = "face", stream = null, vis = false, boom = 0, vel = 0, into = 1, lo = 0, hi = 1, rx = 0, ry = 0, hit = [0, 0], n = 0, shot = null; const vid = document.createElement("video"); vid.muted = vid.playsInline = true;
  const levels = () => { tg.drawImage(src, 0, 0, 24, 24); const d = tg.getImageData(0, 0, 24, 24).data, l = []; for (let i = 0; i < d.length; i += 4) l.push((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255); l.sort((a, b) => a - b); const k = kind === "photo" ? 1 : .25; lo += (l[l.length * .06 | 0] - lo) * k; hi += (l[l.length * .99 | 0] * 1.04 - hi) * k; };
  const off = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; vid.srcObject = null; };
  const use = (s, k) => { src = s; kind = k; into = 0; lo = 0; hi = 1; n = 0; go.textContent = k === "cam" ? "turn it off" : "use my camera"; go.setAttribute("aria-pressed", k === "cam"); };
  go.onclick = async () => {
    if (stream) { off(); use(face, "face"); say.textContent = "camera's off."; return; }
    if (!navigator.mediaDevices?.getUserMedia) { say.textContent = "this browser won't give me a camera. use a photo instead."; return; }
    go.disabled = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); vid.srcObject = stream; await vid.play(); use(vid, "cam"); say.textContent = "that's you. move around, then click yourself."; }
    catch (e) { off(); say.textContent = e.name === "NotAllowedError" ? "you said no to the camera. fair. a photo works too." : "couldn't find a camera. a photo works too."; }
    go.disabled = false;
  };
  $("#ypic").onclick = () => file.click();
  file.onchange = async () => { const f = file.files[0]; file.value = ""; if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = b.width * k; c.height = b.height * k; c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); off(); use(c, "photo"); say.textContent = "move your mouse to look around it. click to blow it up."; } catch { say.textContent = "couldn't open that one. try a jpg or png."; } };
  cv.addEventListener("click", (e) => { if (NV.busy) return; const r = cv.getBoundingClientRect(); hit = [((e.clientX - r.left) / r.width * 2 - 1) * W / H, 1 - (e.clientY - r.top) / r.height * 2]; vel = NV.reduce ? 2 : 7; });

  // five seconds, straight to a video file
  const types = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"], type = window.MediaRecorder && cv.captureStream && types.find((t) => MediaRecorder.isTypeSupported(t)); if (!type) rec.hidden = true;
  rec.onclick = () => {
    if (shot) return; const chunks = [], s = cv.captureStream(30); shot = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 12e6 }); let left = 5; const label = rec.textContent;
    shot.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    shot.onstop = async () => {
      s.getTracks().forEach((t) => t.stop()); shot = null; rec.textContent = label; rec.setAttribute("aria-pressed", false); if (!chunks.length) return; const mp4 = type.includes("mp4"), f = new File(chunks, "me-in-dots." + (mp4 ? "mp4" : "webm"), { type: type.split(";")[0] }); NV.clip = f;
      if (NV.touch && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    };
    shot.start(); rec.setAttribute("aria-pressed", true); rec.textContent = "recording " + left; const id = setInterval(() => { left--; if (left > 0) { rec.textContent = "recording " + left; return; } clearInterval(id); if (shot?.state === "recording") shot.stop(); }, 1000);
  };

  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (!vis && stream && !shot) { off(); use(face, "face"); say.textContent = "i turned your camera off when you scrolled away."; } }, { threshold: .02 }).observe(sect);
  addEventListener("pagehide", off);
  NV.tick((t, dt) => {
    if ((!vis && !shot) || NV.fx.pause) return; if (kind === "face") drawFace(NV.reduce ? 1 : t); if (kind === "cam" && vid.readyState < 2) return;
    if (n++ % 6 === 0 && kind !== "face") levels(); if (kind === "face") { lo = 0; hi = .95; }
    vel -= boom * 34 * dt; vel *= Math.exp(-dt * 5.5); boom = Math.max(0, boom + vel * dt); into = Math.min(1, into + dt / 1.1); const ease = 1 - (1 - into) ** 3;
    const r = cv.getBoundingClientRect(), m = NV.mouse, idle = m.x < -9000 || NV.touch, tx = idle ? Math.sin(t * .7) * .38 : Math.max(-1, Math.min(1, (m.x - r.left - r.width / 2) / innerWidth * 1.6)) * .7, ty = idle ? Math.sin(t * .5) * .1 : Math.max(-1, Math.min(1, (m.y - r.top - r.height / 2) / innerHeight)) * .4, k = 1 - Math.exp(-dt * 5); ry += (tx - ry) * k; rx += (ty - rx) * k;
    const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height, a = (W / H) / (sw / sh);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uCrop, Math.min(1, a), Math.min(1, 1 / a)); gl.uniform2f(U.uRot, rx, ry); gl.uniform2f(U.uLev, lo, hi); gl.uniform2f(U.uHit, ...hit); gl.uniform1f(U.uT, t); gl.uniform1f(U.uBoom, boom); gl.uniform1f(U.uFlip, kind === "cam" ? 1 : 0); gl.uniform1f(U.uIn, ease);
    gl.drawArrays(gl.POINTS, 0, N);
  });
})();
