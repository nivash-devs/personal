(() => {
  const out = $("#out"), cmd = $("#cmd"), term = $("#terminal"), ps1 = $("#ps1"), t0 = Date.now(), log = JSON.parse(NV.store.get("nv_hist") || "[]"); let hi = log.length, mode = null, job = 0;
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };
  const print = (...parts) => { const d = el("div"); d.append(...parts.map((p) => p instanceof Node ? p : document.createTextNode(p))); if (!d.textContent) d.append(document.createElement("br")); out.append(d); while (out.childElementCount > 400) out.firstChild.remove(); out.scrollTop = out.scrollHeight; return d; };
  const dim = (s) => el("span", s, "dim"), link = (t, u) => { const a = el("a", t); a.href = u; a.target = "_blank"; a.rel = "noopener"; return a; }, run = (c, t = c) => { const b = el("button", t); b.type = "button"; b.onclick = () => exec(c); return b; };
  const wait = NV.wait, slug = (n) => n.replace(/ /g, "-"), find = (q) => { q = slug(q.trim()).replace(/\/$/, ""); return q && NV.projects.find((p) => slug(p.n) === q) || (q.length > 2 && NV.projects.find((p) => slug(p.n).includes(q))); };
  const FILES = { "readme.md": "i'm nivash. i'm 14. i make games and apps and post the whole build.\nnothing on this page uses a framework.", "todo.txt": "1. ship\n2. sleep\n(2 is blocked by 1)" };

  const GROUPS = [
    ["breaks the page", { gravity: "everything falls. you can throw it", blackhole: "goodbye", nuke: "3, 2, 1", "sudo rm -rf /": "please don't" }],
    ["plays", { doom: "3d shooter. shoot the bugs", phonk: "writes a new beat every time", donut: "it spins", guess: "10 tries, from my bash game", dodge: "the game above" }],
    ["does something weird", { "say <words>": "the dots spell it", matrix: "you know this one", lights: "off", roll: "do a barrel roll", invert: "white mode", "hack <name>": "very real hacking", vim: "good luck" }],
    ["useful", { about: "me", ls: "my projects", "open <project>": "", github: "what i pushed lately, live", neofetch: "your machine", random: "pick one for me", stop: "stops everything", clear: "" }],
  ];
  const C = {
    help() { for (const [t, o] of GROUPS) { print(dim(t)); for (const k in o) { const c = k.split(" <")[0]; print("  ", run(k === "say <words>" ? "say hello" : k === "hack <name>" ? "hack nasa" : k === "open <project>" ? "ls" : c, k), " ".repeat(Math.max(2, 18 - k.length)), dim(o[k])); } } print(dim("tab completes. arrow up goes back.")); },
    about() { print(FILES["readme.md"]); },
    whoami() { print("a visitor. i'm nivash."); },
    ls(a) { for (const p of NV.projects) print("  ", run("open " + slug(p.n), slug(p.n) + "/"), " ".repeat(Math.max(2, 19 - p.n.length)), dim(p.d)); print("  ", run("cat readme.md", "readme.md"), "   ", run("cat todo.txt", "todo.txt"), /a/.test(a) ? "   " : "", /a/.test(a) ? run("cat .secrets", ".secrets") : ""); },
    cat(a) { const p = find(a); if (a === ".secrets") return print("permission denied. try sudo."); if (FILES[a]) return print(FILES[a]); if (p) return print(p.d, " ", link("open", p.u)); print(a ? "no such file: " + a : "meow."); },
    open(a) { const p = find(a); if (!p) return print("open what? try ", run("ls")); print("opening ", link(p.n, p.u)); window.open(p.u, "_blank", "noopener"); },
    echo(a) { print(a); },
    clear() { out.replaceChildren(); },
    gravity: () => go("gravity on. grab things and throw them. esc puts it back.", NV.gravity), nuke: () => go("bye.", NV.nuke), blackhole: () => go("don't look directly at it.", NV.blackhole),
    say(a) { if (!a) return print("say what? like: ", run("say hello")); fold(); NV.say(a.slice(0, 24)); },
    matrix() { print("wake up."); NV.matrix(); }, doom() { print("loading not doom..."); NV.doom(); },
    dodge() { fold(); $("#play").scrollIntoView(); },
    lights() { print(NV.lights() ? "lights on." : "lights off. type it again to turn them back on."); }, roll() { NV.roll(); print("wheee."); }, invert() { NV.invert(); print("done. my eyes."); },
    phonk() { NV.phonk(); print("a new one, made just now. ", run("phonk", "another"), "  ", run("stop")); },
    stop() { NV.phonkOff(); NV.stopAll(); print("stopped."); },
    random() { const k = ["gravity", "blackhole", "nuke", "matrix", "doom", "phonk", "donut", "roll", "say good luck", "hack nasa"], c = k[Math.random() * k.length | 0]; print(dim("rolled: " + c)); setTimeout(() => exec(c), 500); },
    async donut() {
      const pre = el("pre", "", "tiny"); print(pre); const id = ++job; let A = 0, B = 0; const w = 70, h = 24;
      for (let f = 0; f < 420 && id === job && pre.isConnected; f++) {
        const b = Array(w * h).fill(" "), z = new Float32Array(w * h), cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
        for (let j = 0; j < 6.28; j += .07) for (let i = 0; i < 6.28; i += .025) { const ct = Math.cos(j), st = Math.sin(j), cp = Math.cos(i), sp = Math.sin(i), H = ct + 2, D = 1 / (sp * H * sA + st * cA + 5), T = sp * H * cA - st * sA, x = w / 2 + 34 * D * (cp * H * cB - T * sB) | 0, y = h / 2 + 17 * D * (cp * H * sB + T * cB) | 0, o = x + w * y, N = 8 * ((st * sA - sp * ct * cA) * cB - sp * ct * sA - st * cA - cp * ct * sB) | 0; if (y >= 0 && y < h && x >= 0 && x < w && D > z[o]) { z[o] = D; b[o] = ".,-~:;=!*#$@"[Math.max(0, N)]; } }
        let s = ""; for (let r = 0; r < h; r++) s += b.slice(r * w, r * w + w).join("") + "\n"; pre.textContent = s; if (!f) out.scrollTop = out.scrollHeight; A += .06; B += .03; await wait(40);
      }
    },
    guess() { const n = 1 + (Math.random() * 100 | 0); let k = 10; print("i picked a number from 1 to 100. you get 10 tries. q quits."); mode = { ps: "?", fn(q) { if (q === "q") { mode = null; return print("it was " + n + "."); } const v = parseInt(q, 10); if (!(v >= 1 && v <= 100)) return print("a number, bro. 1 to 100."); k--; if (v === n) { mode = null; NV.fx.wave(innerWidth / 2, innerHeight / 2, 2); return print(`yes. ${n}. took you ${10 - k}.`); } if (!k) { mode = null; return print("out of tries. it was " + n + "."); } print((v < n ? "higher" : "lower") + ". " + k + " left."); } }; },
    vim() { print("~\n~\n~\n~  vim - vi improved, you - trapped\n~\n~"); let k = 0; const no = ["that's not how you leave.", "still here.", "people have lived in here for years.", "ok the answer is :q!"]; mode = { ps: ":", fn(q) { if (/^:?(q!?|wq!?|x)$/.test(q)) { mode = null; return print("you made it out. most don't."); } print(no[Math.min(k++, 3)]); } }; },
    async hack(a) {
      const id = ++job, who = (a || "yourself").slice(0, 40), ok = () => id === job; print("target: " + who); await wait(500);
      for (const s of ["finding ip address", "bypassing firewall", "guessing password", "downloading files"]) { if (!ok()) return; const d = print(""); for (let i = 0; i <= 20 && ok(); i++) { d.textContent = s.padEnd(20) + "[" + "#".repeat(i).padEnd(20, ".") + "]"; await wait(18 + Math.random() * 60); } }
      if (!ok()) return; await wait(300); print("password was: password123"); await wait(500); print("found 1 file: homework_final_FINAL_v2.docx"); await wait(900); if (ok()) print(dim("jk. this is a website. it can't hack anything."));
    },
    neofetch() {
      const n = navigator, L = ["##  ####  ", "####  ### ", "###    ###", "##      ##", "##      ##", "##      ##"], gl = document.createElement("canvas").getContext("webgl"), x = gl?.getExtension("WEBGL_debug_renderer_info"), gpu = x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL), s = Math.round((Date.now() - t0) / 1000), ua = n.userAgent, br = n.brave ? "brave" : /edg\//i.test(ua) ? "edge" : /opr\//i.test(ua) ? "opera" : /firefox/i.test(ua) ? "firefox" : /chrome/i.test(ua) ? "chrome" : /safari/i.test(ua) ? "safari" : "no idea";
      const I = ["you@nivash", "browser   " + br, "screen    " + screen.width + "x" + screen.height, "cpu       " + (n.hardwareConcurrency || "?") + " threads", "gpu       " + (gpu ? gpu.replace(/^ANGLE \(|\)$/g, "").split(/ Direct3D| \(0x/)[0].slice(0, 46) : "hidden"), "uptime    " + (s / 60 | 0) + "m " + s % 60 + "s on this page   " + NV.fx.info?.()];
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); print(el("pre", L.map((l, i) => l + "    " + I[i]).join("\n"))); print(dim("this stays in your browser. nothing is sent anywhere."));
    },
    async github() {
      const d = print(dim("asking github..."));
      try {
        const r = await fetch("https://api.github.com/users/nivash-devs/repos?sort=pushed&per_page=8"); if (!r.ok) throw new Error(r.status === 403 ? "github says slow down. try again in a bit." : "github said " + r.status + ".");
        const j = await r.json(); d.remove(); for (const x of j) { const h = (Date.now() - new Date(x.pushed_at)) / 36e5, w = h < 1 ? "just now" : h < 24 ? (h | 0) + "h ago" : (h / 24 | 0) + "d ago"; print("  ", link(x.name.toLowerCase(), "https://github.com/nivash-devs/" + encodeURIComponent(x.name)), " ".repeat(Math.max(2, 26 - x.name.length)), dim((x.language || "-").toLowerCase().padEnd(13) + "pushed " + w)); }
      } catch (e) { d.textContent = /github/.test(e.message) ? e.message : "couldn't reach github."; }
    },
    sudo(a) {
      if (/^rm\s+-\w*r\w*\s*\/?/.test(a) || /^rm\s+-rf/.test(a)) { print("ok."); return NV.rm((s) => print(s)); }
      if (a === "cat .secrets") return print("the cube solver took longer than the cube.\ni googled how to center a div today."); if (/make me a sandwich/.test(a)) return print("okay."); print(a ? "you're not on the list." : "sudo what?");
    },
    rm() { print("permission denied. you'd need sudo for that."); }, ship() { print("shipped."); NV.fx.wave(innerWidth / 2, innerHeight / 2, 2); },
  };
  NV.commands = Object.keys(C);
  const go = (s, fn) => { print(s); Promise.resolve(fn()).catch((e) => { NV.stopAll(); print("that broke for real: " + e.message); }); };
  const dist = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = q; } } return d[b.length]; };

  function exec(raw) {
    const q = raw.trim(); if (!q) return; print(el("span", (mode ? mode.ps : "$") + " " + q, "you"));
    if (mode) { mode.fn(q.toLowerCase()); ps1.textContent = mode ? mode.ps : "~ $"; return; }
    job++; if (log[log.length - 1] !== q) { log.push(q); if (log.length > 60) log.shift(); NV.store.set("nv_hist", JSON.stringify(log)); } hi = log.length;
    const [c, ...r] = q.split(/\s+/), k = c.toLowerCase(), arg = r.join(" ");
    if (Object.hasOwn(C, k)) C[k](k === "say" || k === "echo" || k === "hack" ? arg : arg.toLowerCase());
    else { const n = Object.keys(C).filter((x) => x.length > 2).map((x) => [dist(k, x), x]).sort((a, b) => a[0] - b[0])[0]; n[0] <= 2 ? print("no " + k + " here. did you mean ", run(n[1]), "?") : print("no " + k + " here. try ", run("help"), "."); }
    ps1.textContent = mode ? mode.ps : "~ $";
  }
  NV.exec = exec;
  const names = () => Object.keys(C).filter((k) => k.length > 1).sort();
  cmd.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const v = cmd.value; cmd.value = ""; exec(v); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) cmd.value = log[--hi]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(log.length, hi + 1); cmd.value = log[hi] || ""; }
    else if (e.key === "Tab" && cmd.value) { const m = /^(open|cat)\s+(\S*)$/.exec(cmd.value), pool = m ? NV.projects.map((p) => slug(p.n)) : names(), pre = m ? m[2] : cmd.value, o = pool.filter((n) => n.startsWith(pre)); if (o.length) e.preventDefault(); if (o.length === 1) cmd.value = (m ? m[1] + " " : "") + o[0]; else if (o.length > 1) print(dim(o.join("  "))); }
    else if (e.key === "c" && e.ctrlKey && !getSelection().toString()) { job++; mode = null; ps1.textContent = "~ $"; cmd.value = ""; print(dim("^C")); }
    else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); C.clear(); }
    else if (e.key === "Escape" && !NV.busy) fold();
  });
  term.addEventListener("click", (e) => { if (!NV.touch && !e.target.closest("button,a") && !getSelection().toString()) cmd.focus({ preventScroll: true }); });

  // open it from anywhere
  const fold = () => { term.classList.remove("float"); cmd.blur(); };
  const pop = () => { const r = $("#slot").getBoundingClientRect(); if (!(r.top < innerHeight * .6 && r.bottom > innerHeight * .4)) term.classList.add("float"); cmd.focus({ preventScroll: true }); };
  $("#tclose").onclick = fold; $("#slash").onclick = pop;
  new IntersectionObserver((es) => { if (es[0].isIntersecting && !NV.busy) term.classList.remove("float"); }, { threshold: .5 }).observe($("#slot"));
  addEventListener("keydown", (e) => { if ((e.key === "/" || e.key === "`") && !NV.busy && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); pop(); } });
  const seq = "arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright b a"; let keys = []; addEventListener("keydown", (e) => { keys.push(e.key.toLowerCase()); keys = keys.slice(-10); if (keys.join(" ") === seq) { print("you found the old one."); NV.doom(); } });
  for (const c of ["gravity", "blackhole", "doom", "phonk", "say hello", "nuke", "sudo rm -rf /", "help"]) { const b = el("button", c, "ph"); b.type = "button"; b.onclick = () => exec(c); $("#chips").append(b); }
  print("welcome. type ", run("help"), " or press the buttons below."); print(dim("press / anywhere on the page to open this."));
})();
