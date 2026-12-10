/* Night glass mocks (2026-12-10): the evening view of kitchen.svg with the window glass in each option.
   All darker than #86B5D8 (Ari: "they should all be darker than your initial example").
   Glass has two drawn colours: #F6F9EF (panes) and #EFFBFC (a few lighter pieces); each option keeps that step. */
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../../../frontend/node_modules/playwright"));
const DIR = __dirname;
const svg = fs.readFileSync(path.join(DIR, "../../kitchen.svg"), "utf8");

const OPTIONS = {
  A: { name: "dusk blue", pane: "#5E7FA8", light: "#6A8BB3" },
  B: { name: "deep blue", pane: "#3E5680", light: "#4A628C" },
  C: { name: "navy", pane: "#26324F", light: "#303D5C" },
  D: { name: "slate (v17 dusk)", pane: "#4B5578", light: "#56618A" },
  // after Ari's pick: C with the night copies of the frame pieces inside the glass outline shown
  C2: { name: "navy, frame fixed", pane: "#26324F", light: "#303D5C", night: true },
};
const HIDE = '[data-layer="eclair 3 bite 1"],[data-layer="eclair 3 bite 2"]{display:none}';

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 868, height: 485 }, deviceScaleFactor: 2 });
  const shots = {};
  for (const [k, o] of Object.entries(OPTIONS)) {
    const css = `${HIDE} ${o.night ? "" : '[data-part="night"]{display:none}'} [data-layer="glass"] [fill="#F6F9EF"]{fill:${o.pane}} [data-layer="glass"] [fill="#EFFBFC"]{fill:${o.light}}`;
    await p.setContent(`<style>body{margin:0}${css}</style>${svg}`);
    const file = path.join(DIR, `${k}.png`);
    await p.screenshot({ path: file, clip: { x: 0, y: 0, width: 868, height: 485 } });
    shots[k] = fs.readFileSync(file).toString("base64");
  }
  // compare sheet: window close-ups, labelled
  const W = 390, H = 500; // whole window at 2x: x 683-868, y 53-294
  const N = Object.keys(OPTIONS).length;
  await p.setViewportSize({ width: N * (W + 12) + 12, height: H + 70 });
  await p.setContent(`<body style="margin:0;padding:12px;background:#f4efe4;font:600 15px system-ui;display:flex;gap:12px">` +
    Object.entries(OPTIONS).map(([k, o]) =>
      `<div><div style="width:${W}px;height:${H}px;overflow:hidden;position:relative;border:1px solid #bbb">
        <img src="data:image/png;base64,${shots[k]}" style="position:absolute;width:1736px;left:-${676 * 2}px;top:-${46 * 2}px"></div>
        <div style="margin-top:6px">${k}: ${o.name} <span style="font-weight:400">${o.pane}</span></div></div>`).join("") + "</body>");
  await p.screenshot({ path: path.join(DIR, "compare.png") });
  await b.close();
  console.log("A-D and compare.png in " + DIR);
})();
