/* Checks design/kitchen-w1/kitchen.svg (made by prep.cjs) against source.svg and REFERENCE.md.
   Run: node design/kitchen-w1/check.cjs        Exit code 1 if anything fails.
   Writes shots/diff.png: red where kitchen.svg and source.svg differ (day view, evening light and bites hidden). */
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../frontend/node_modules/playwright"));
const { OBJECTS, LAYERS, COLOURS } = require("./prep.cjs");

const DIR = __dirname;
const W = 868, H = 485, SCALE = 2;
const MAX_DIFF = 0.0005; // share of pixels allowed to differ (0.05%)

const fails = [];
const ok = (cond, msg) => { console.log((cond ? "  ok   " : "  FAIL ") + msg); if (!cond) fails.push(msg); };

(async () => {
  const src = fs.readFileSync(path.join(DIR, "source.svg"), "utf8");
  const out = fs.readFileSync(path.join(DIR, "kitchen.svg"), "utf8");
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });

  /* 1-3: structure and colours, read in the browser */
  await p.setContent("<body style='margin:0'><div id=s>" + src + "</div><div id=k>" + out + "</div></body>");
  const r = await p.evaluate(({ OBJECTS, LAYERS, COLOURS }) => {
    const k = document.querySelector("#k svg"), s = document.querySelector("#s svg");
    const SHAPES = "path,rect,circle,ellipse,line,polygon,polyline";
    const res = {};
    res.objCounts = OBJECTS.map(o => [o, k.querySelectorAll(`g[data-obj="${o}"]`).length]);
    res.extraObjs = [...k.querySelectorAll("g[data-obj]")].map(g => g.dataset.obj).filter(o => !OBJECTS.includes(o));
    res.layers = LAYERS.map(l => [l, !!k.querySelector(`g[data-layer="${l}"]`), !!k.getElementById ? !!k.querySelector(`[id="${l}"]`) : false]);
    const inMask = el => el.closest("mask, defs");
    res.loose = [...k.querySelectorAll(SHAPES)].filter(el => !inMask(el) && !el.closest("g[data-obj],g[data-layer]")).map(el => el.id || el.tagName);
    res.badIds = [...k.querySelectorAll("[id]")].map(e => e.id).filter(id => /[\u0080-ÿ]/.test(id));
    // colours: each shape against the source shape with the same geometry (prep.cjs may move a shape, never reshape it)
    const key = el => el.tagName + "|" + ["d", "x", "y", "width", "height", "transform"].map(n => el.getAttribute(n)).join("|");
    const ks = [...k.querySelectorAll(SHAPES)].filter(el => !el.closest('[data-part="night"], clipPath')), pool = new Map();
    for (const el of s.querySelectorAll(SHAPES)) { const q = pool.get(key(el)) || []; q.push(el); pool.set(key(el), q); }
    const ss = ks.map(el => (pool.get(key(el)) || []).shift());
    res.shapeCounts = [s.querySelectorAll(SHAPES).length, ks.length, ss.filter(Boolean).length];
    const wrong = [], changed = [];
    const table = {};
    for (const c of COLOURS) for (const [hex, v] of Object.entries(c.shades)) for (const l of c.layers) table[l + "|" + hex.toUpperCase()] = { v, skip: c.skip || [] };
    ks.forEach((el, i) => {
      const se = ss[i]; if (!se) return;
      const obj = el.closest("g[data-obj],g[data-layer]");
      const name = obj ? (obj.dataset.obj || obj.dataset.layer) : "";
      for (const a of ["fill", "stroke"]) {
        const sv = (se.getAttribute(a) || "").toUpperCase();
        const ev = el.style.getPropertyValue(a);
        const t = table[name + "|" + sv];
        const skipped = t && t.skip.some(sel => el.closest(sel));
        if (t && !skipped) {
          if (!ev.includes(`var(--${t.v}`)) wrong.push(`${el.id}: ${a} ${sv} should use --${t.v}`);
        } else {
          if (ev) changed.push(`${el.id}: ${a} styled ${ev}`);
          if ((el.getAttribute(a) || "").toUpperCase() !== sv) changed.push(`${el.id}: ${a} ${sv} -> ${el.getAttribute(a)}`);
        }
      }
    });
    res.wrong = wrong; res.changed = changed;
    res.night = k.querySelectorAll('[data-part="night"]').length;
    res.rainbowSlot = !!k.querySelector('g[data-layer="rainbows"]');
    return res;
  }, { OBJECTS, LAYERS, COLOURS });

  console.log("Objects");
  for (const [o, n] of r.objCounts) ok(n === 1, `g[data-obj="${o}"] x${n}`);
  ok(r.extraObjs.length === 0, "no objects outside REFERENCE's list " + r.extraObjs.join(", "));
  ok(r.loose.length === 0, "no shape outside an object or layer group " + r.loose.slice(0, 5).join(", "));
  ok(r.badIds.length === 0, "no garbled ids " + r.badIds.slice(0, 3).join(", "));
  console.log("Layers by name");
  for (const [l, byData, byId] of r.layers) ok(byData && byId, `${l} (data-layer and id)`);
  ok(r.rainbowSlot, "empty rainbows slot above the objects");
  console.log("Colours");
  ok(r.shapeCounts.every(n => n === r.shapeCounts[0]), `same shapes, matched by geometry (source / kitchen / matched: ${r.shapeCounts.join(" / ")})`);
  ok(r.wrong.length === 0, "every colour that may change uses its variable " + r.wrong.slice(0, 5).join("; "));
  ok(r.changed.length === 0, "no other fill or stroke changed " + r.changed.slice(0, 5).join("; "));

  /* 4: pixel diff, day view */
  ok(r.night > 0, `night copies of the frame pieces inside the glass outline (${r.night})`);
  console.log("Pixel diff (day, evening light, night copies and bites hidden)");
  const shot = async (svg, hideSel) => {
    await p.setContent("<body style='margin:0'>" + svg + "</body>");
    await p.evaluate(sel => sel.forEach(q => document.querySelectorAll(q).forEach(e => (e.style.display = "none"))), hideSel);
    return (await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } })).toString("base64");
  };
  const a = await shot(src, ['[id="evening light"]', '[id="eclair 3 bite 1"]', '[id="eclair 3 bite 2"]']);
  const c = await shot(out, ['[data-part="night"]', '[data-layer="evening light"]', '[data-layer="eclair 3 bite 1"]', '[data-layer="eclair 3 bite 2"]']);
  await p.setContent("<body style='margin:0'><canvas id=c></canvas></body>");
  const d = await p.evaluate(async ([a, c]) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
    const [ia, ic] = await Promise.all([load(a), load(c)]);
    const cv = document.getElementById("c"); cv.width = ia.width; cv.height = ia.height;
    const x = cv.getContext("2d");
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height);
    x.drawImage(ic, 0, 0); const dc = x.getImageData(0, 0, cv.width, cv.height);
    const out = x.createImageData(cv.width, cv.height); let n = 0;
    for (let i = 0; i < da.data.length; i += 4) {
      const m = Math.max(Math.abs(da.data[i] - dc.data[i]), Math.abs(da.data[i + 1] - dc.data[i + 1]), Math.abs(da.data[i + 2] - dc.data[i + 2]));
      const g = (da.data[i] + da.data[i + 1] + da.data[i + 2]) / 3;
      if (m > 8) { n++; out.data.set([255, 0, 0, 255], i); } else out.data.set([g, g, g, 90], i);
    }
    x.putImageData(out, 0, 0);
    return { n, total: da.data.length / 4, png: cv.toDataURL("image/png").split(",")[1] };
  }, [a, c]);
  fs.mkdirSync(path.join(DIR, "shots"), { recursive: true });
  fs.writeFileSync(path.join(DIR, "shots/diff.png"), Buffer.from(d.png, "base64"));
  ok(d.n / d.total <= MAX_DIFF, `${d.n} of ${d.total} pixels differ (${((100 * d.n) / d.total).toFixed(4)}%, limit ${MAX_DIFF * 100}%); see shots/diff.png`);

  await b.close();
  console.log(fails.length ? `\n${fails.length} failed` : "\nall passed");
  process.exit(fails.length ? 1 : 0);
})();
