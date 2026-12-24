// How long since the last push, and what it was. Public GitHub data, kept for ten minutes.
(() => {
  const USER = "nivash-devs", KEY = "nv_now", sect = $("#now"), list = $("#nowlist"), since = $("#since"), api = "https://api.github.com/";
  const ago = (d) => { const m = Math.max(0, (Date.now() - new Date(d)) / 6e4), n = m < 60 ? Math.max(1, m | 0) : m < 2880 ? m / 60 | 0 : m / 1440 | 0, w = m < 60 ? "minute" : m < 2880 ? "hour" : "day"; return `${n} ${w}${n === 1 ? "" : "s"}`; };
  const get = async (p) => { const r = await fetch(api + p); if (!r.ok) throw new Error(r.status); return r.json(); };
  async function pull() {
    try { const o = JSON.parse(NV.store.get(KEY)); if (o && Date.now() - o.at < 6e5) return o.rows; } catch {}
    const repos = (await get(`users/${USER}/repos?sort=pushed&per_page=12`)).filter((r) => !r.fork && !r.archived).slice(0, 4);
    const rows = await Promise.all(repos.map(async (r) => {
      let msg = ""; try { msg = (await get(`repos/${USER}/${encodeURIComponent(r.name)}/commits?per_page=1`))[0].commit.message.split("\n")[0]; } catch {}
      return { n: r.name === "personal" ? "this website" : r.name, u: `https://github.com/${USER}/${encodeURIComponent(r.name)}`, d: r.pushed_at, msg };
    }));
    NV.store.set(KEY, JSON.stringify({ at: Date.now(), rows })); return rows;
  }
  let was = "";
  const draw = (rows) => { const s = ago(rows[0].d); if (s !== was) { was = s; since.textContent = s; NV.fx.now?.(s); } rows.forEach((r) => { r.el.textContent = ago(r.d) + " ago"; }); };
  pull().then(async (rows) => {
    if (!rows.length) throw new Error("nothing pushed");
    for (const r of rows) {
      const li = document.createElement("li"), a = document.createElement("a"), t = document.createElement("time"), h = document.createElement("h3"), p = document.createElement("p");
      a.className = "ph"; a.href = r.u; h.textContent = r.n; p.textContent = r.msg; r.el = t; a.append(t, h, p); li.append(a); list.append(li);
    }
    await document.fonts.load("900 300px Geist").catch(() => {}); draw(rows); setInterval(() => draw(rows), 30000);
  }).catch(() => { sect.hidden = true; });
})();
