/* Turns Ari's final Wave 1 drawing (source.svg, never edited by hand) into kitchen.svg for the app.
   Run: node design/kitchen-w1/prep.cjs   then   node design/kitchen-w1/check.cjs

   REFERENCE.md prep steps 1, 2, 3 and 5 are already done in the drawing (Figma steps 1-4). This script does the rest:
   - step 4: the colours that may change become CSS variables, through COLOURS below. Each variable falls back to
     Ari's own colour (decided 2026-12-10), so the kitchen looks the same until a page sets the variable.
   - step 7: data-obj="<object>" on each object group, data-layer on the layers code shows or hides,
     and each object's bounding box as its hit area (hit-areas.json; cast shadows left out, clipped to the canvas).
   Also: night copies of the window-frame pieces inside the glass outline (data-part="night"), so they are shaded
   at night like the rest of the frame; fixes the garbled em dashes in Figma's ids, and leaves an empty "rainbows" slot above the objects. */
const fs = require("fs");
const path = require("path");

/* Objects as named in REFERENCE.md (each a top-level layer in source.svg) */
const OBJECTS = ["wall", "counter", "cabinets", "cupboard", "library", "clipboard", "ideas", "whiteboard", "rack",
  "notebook", "journals", "box", "mixer", "eclair 1", "eclair 2", "eclair 3", "window", "crystal"];
/* Layers code shows or hides; findable by data-layer and by id */
const LAYERS = ["evening light", "glass", "eclair 3 bite 1", "eclair 3 bite 2", "rainbows"];

/* The window frame's shades: every colour in the window layer except ink outlines, glass, bottles, the sill
   shadow and the strip of wall beside the frame. Each keeps Ari's colour as its fallback. */
const TRIM = ["B2A798", "ACA59B", "AB9D88", "AE8F70", "A88E76", "AE8F6F", "B88355", "977753", "A06C44", "93734F",
  "966B44", "896C4D", "936842", "8B6848", "876443", "8A633C", "816343", "865D3C", "855E3C", "7B553C", "835433",
  "755234", "785031", "754E2F", "735430", "664630", "68472C", "613E25", "583720", "533521", "55311D", "4B301D",
  "462E1D", "432B1A", "422918"];

/* The one colour table. layers: where the colour is mapped (the same hex elsewhere is left alone).
   skip: parts of those layers that keep their colour. */
const COLOURS = [
  { name: "cabinets", layers: ["cabinets", "cupboard"],
    shades: { "#729758": "cab-light", "#53783D": "cab", "#435834": "cab-shade", "#3D4F2E": "cab-dark" } },
  { name: "wall", layers: ["wall", "window", "evening light"], // in window, only the strip of wall beside the frame has this colour
    shades: { "#F5E5C4": "wall" } },
  { name: "box blues", layers: ["box"],
    shades: { "#6377A0": "blue-light", "#3C5789": "blue", "#283664": "blue-dark" } },
  { name: "window frame", layers: ["window"],
    skip: ['[id="glass"]', '[id^="bottle "]', '[id="sill shadow"]', '[id="left side wall beside frame"]'],
    shades: Object.fromEntries(TRIM.map(h => ["#" + h, "trim-" + h])) },
];

module.exports = { OBJECTS, LAYERS, COLOURS };
if (require.main !== module) return;

const { chromium } = require(path.join(__dirname, "../../frontend/node_modules/playwright"));
const DIR = __dirname;

(async () => {
  const src = fs.readFileSync(path.join(DIR, "source.svg"), "utf8");
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 868, height: 485 } });
  /* Night frame (Ari, 2026-12-10): the night shade in `evening light` leaves the 25 glass shapes unshaded so code can
     colour the glass, but a few window-frame pieces lie inside the glass outline (the top edge of the upper right
     pane, the middle bar behind the crystals, slivers by the sill) and so stayed lit at night. Find each window
     piece that shows on top inside a hole of the shade; it gets a night copy below. */
  await p.setContent("<body style='margin:0'>" + src + "</body>");
  const nightIds = await p.evaluate(() => {
    const top = name => document.querySelector(`[id="${name}"]`) || [...document.querySelectorAll("g")].find(g => g.id === name);
    const shade = [...document.querySelectorAll("g")].find(g => g.id === "night shade").querySelectorAll("path");
    [...document.querySelectorAll("g")].find(g => g.id === "evening light").style.pointerEvents = "none";
    const win = top("window"), svg = document.querySelector("svg"), pt = svg.createSVGPoint(), ids = new Set();
    const bb = win.getBBox();
    for (let x = bb.x; x < bb.x + bb.width; x += 0.5) for (let y = bb.y; y < bb.y + bb.height; y += 0.5) {
      pt.x = x; pt.y = y;
      if ([...shade].some(s => s.isPointInFill(pt))) continue;
      const el = document.elementFromPoint(x, y);
      // matched by geometry, not id: the page's HTML parser reads Figma's garbled ids differently
      if (el && win.contains(el) && el !== win && !el.closest('[id="glass"],[id^="bottle "]')) ids.add(el.tagName.toLowerCase() + "|" + ["d", "x", "y", "width", "height", "transform"].map(n => el.getAttribute(n)).join("|"));
    }
    return [...ids];
  });

  const { svg, missing } = await p.evaluate(({ src, OBJECTS, LAYERS, COLOURS, nightIds }) => {
    const doc = new DOMParser().parseFromString(src, "image/svg+xml");
    const root = doc.documentElement;
    const missing = [];

    // Figma wrote em dashes as UTF-8 read as Latin-1 (once or twice): decode until clean
    const fix = s => { for (let i = 0; i < 3 && /[À-ÿ][\u0080-¿]/.test(s); i++) { try { s = decodeURIComponent(escape(s)); } catch { break; } } return s; };
    const top0 = name => [...root.querySelectorAll("g")].find(g => g.id === name);
    const night = new Set([...top0("window").querySelectorAll("*")].filter(el => nightIds.includes(el.tagName.toLowerCase() + "|" + ["d", "x", "y", "width", "height", "transform"].map(n => el.getAttribute(n)).join("|"))));
    for (const el of root.querySelectorAll("[id]")) el.id = fix(el.id);

    const scene = [...root.querySelectorAll("g")].find(g => g.id.startsWith("Kitchen"));
    scene.id = "kitchen";
    const top = name => [...scene.children].find(c => c.id === name);

    for (const o of OBJECTS) { const g = top(o); if (g) g.setAttribute("data-obj", o); else missing.push(o); }

    // counter pieces Figma left at the bottom of the box layer go back to the counter (step 1's rule: the
    // name before " — " or "(from" says whose piece it is), so the box's glow and hit area are the box only
    // The box's cast shadow sits under them, so it moves too, first, to keep the picture the same.
    for (const el of [...top("box").children]) if (/^(box shadow$|counter( —| back edge))/.test(el.id)) top("counter").appendChild(el);

    // each object's own cast shadow: code can leave it out of the glow; hit areas leave it out
    for (const o of OBJECTS) for (const el of top(o).children) if (/ shadow$/.test(el.id)) el.setAttribute("data-part", "shadow");
    for (const l of LAYERS) {
      const g = l === "glass" ? root.querySelector('[id="glass"]') : top(l);
      if (g) g.setAttribute("data-layer", l); else if (l !== "rainbows") missing.push(l);
    }

    // empty slot for rainbows: above every object, under the evening light
    const rb = doc.createElementNS("http://www.w3.org/2000/svg", "g");
    rb.id = "rainbows"; rb.setAttribute("data-layer", "rainbows");
    scene.insertBefore(rb, top("evening light"));

    // colours that may change -> CSS variables, Ari's colour as the fallback
    for (const c of COLOURS) for (const layer of c.layers) {
      const g = top(layer);
      for (const el of g.querySelectorAll("*")) {
        if ((c.skip || []).some(sel => el.closest(sel))) continue;
        for (const a of ["fill", "stroke"]) {
          const hex = (el.getAttribute(a) || "").toUpperCase();
          const key = Object.keys(c.shades).find(k => k.toUpperCase() === hex);
          if (key) el.style.setProperty(a, `var(--${c.shades[key]}, ${key})`);
        }
      }
    }
    // night copies: each piece again, right above itself, in the night shade's colour and blend, clipped to the
    // glass shapes (exactly the shade's holes there). data-part="night": code shows them with the evening light.
    const NS = "http://www.w3.org/2000/svg";
    const clip = doc.createElementNS(NS, "clipPath");
    clip.id = "night-glass";
    for (const g of root.querySelector('[id="glass"]').querySelectorAll("path,rect")) {
      const c = g.cloneNode(false); c.removeAttribute("id"); c.removeAttribute("style"); clip.appendChild(c);
    }
    let defs = root.querySelector("defs");
    if (!defs) { defs = doc.createElementNS(NS, "defs"); root.appendChild(defs); }
    defs.appendChild(clip);
    for (const el of night) {
      const c = el.cloneNode(true);
      c.id = el.id + " (night)";
      for (const k of [c, ...c.querySelectorAll("*")]) { if (k !== c) k.removeAttribute("id"); if (k.hasAttribute("fill")) k.setAttribute("fill", "#6B7BB8"); k.style.removeProperty("fill"); }
      if (c.hasAttribute("stroke")) c.setAttribute("stroke", "#6B7BB8");
      c.setAttribute("fill", "#6B7BB8");
      c.setAttribute("clip-path", "url(#night-glass)");
      c.style.setProperty("mix-blend-mode", "multiply");
      c.setAttribute("data-part", "night");
      el.after(c);
    }
    return { svg: new XMLSerializer().serializeToString(root), missing, night: [...night].map(e => e.id) };
  }, { src, OBJECTS, LAYERS, COLOURS, nightIds });

  if (missing.length) { console.error("Not found in source.svg: " + missing.join(", ")); process.exit(1); }
  fs.writeFileSync(path.join(DIR, "kitchen.svg"), svg + "\n");
  console.log(`night copies: ${nightIds.length} window pieces`);

  // hit areas: each object group's bounding box, in the drawing's 868 x 485 units
  await p.setContent("<body style='margin:0'>" + svg + "</body>");
  const hits = await p.evaluate(OBJECTS => Object.fromEntries(OBJECTS.map(o => {
    // the group's box without its cast shadow
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const el of document.querySelector(`g[data-obj="${o}"]`).children) {
      if (!el.getBBox || el.dataset.part === "shadow") continue;
      const bb = el.getBBox(); if (!bb.width && !bb.height) continue;
      x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y); x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height);
    }
    const x = Math.max(0, Math.floor(x0)), y = Math.max(0, Math.floor(y0));
    return [o, [x, y, Math.min(868, Math.ceil(x1)) - x, Math.min(485, Math.ceil(y1)) - y]];
  })), OBJECTS);
  fs.writeFileSync(path.join(DIR, "hit-areas.json"), "{\n" +
    Object.entries(hits).map(([k, v]) => `  ${JSON.stringify(k)}: [${v.join(", ")}]`).join(",\n") + "\n}\n");
  await b.close();
  console.log(`kitchen.svg ${Math.round(svg.length / 1024)} KB, hit-areas.json (${OBJECTS.length} objects, x y w h)`);
})();
