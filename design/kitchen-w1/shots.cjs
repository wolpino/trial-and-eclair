/* Pictures of kitchen.svg for Ari to look at: node design/kitchen-w1/shots.cjs  ->  design/kitchen-w1/shots/*.png
   The glow here is a stand-in (an amber drop-shadow on the object's group) to show each object's own outline;
   the real glow is built in the app (#180). */
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../frontend/node_modules/playwright"));

const DIR = __dirname;
const svg = fs.readFileSync(path.join(DIR, "kitchen.svg"), "utf8");
const GLOW = ["box", "notebook", "journals", "ideas", "whiteboard", "library", "clipboard", "rack"];
const HIDE_DAY = ['[data-part="night"]', '[data-layer="evening light"]', '[data-layer="eclair 3 bite 1"]', '[data-layer="eclair 3 bite 2"]'];
const NIGHT_GLASS = '[data-layer="glass"] [fill="#F6F9EF"]{fill:#26324F} [data-layer="glass"] [fill="#EFFBFC"]{fill:#303D5C}';
const EATEN = ['[data-obj="eclair 1"]', '[data-obj="eclair 2"]', '[data-obj="eclair 3"]', '[data-layer="eclair 3 bite 1"]', '[data-layer="eclair 3 bite 2"]'];

const shots = {
  day: { hide: HIDE_DAY },
  // evening: the drawn evening light, the frame's night copies, and the night glass (Ari's pick C, 2026-12-10)
  evening: { hide: HIDE_DAY.slice(2), css: NIGHT_GLASS },
  "eclair-3-bitten-once": { hide: ['[data-part="night"]', '[data-layer="evening light"]', '[data-obj="eclair 3"]', '[data-layer="eclair 3 bite 2"]'] },
  "eclair-3-bitten-twice": { hide: ['[data-part="night"]', '[data-layer="evening light"]', '[data-obj="eclair 3"]', '[data-layer="eclair 3 bite 1"]'] },
  "rack-empty": { hide: ['[data-part="night"]', '[data-layer="evening light"]', ...EATEN] },
  // what a cook's recolour would reach: cabinets, wall and box in loud test colours
  "recolour-test": { hide: HIDE_DAY, css: "svg{--cab-light:#e98ad0;--cab:#c2409f;--cab-shade:#9c2f80;--cab-dark:#7a2163;--wall:#bfe3ff;--blue-light:#f2a65a;--blue:#d9782d;--blue-dark:#a5531a}" },
};
for (const o of GLOW) shots["glow-" + o] = { hide: HIDE_DAY, css: `g[data-obj="${o}"]{filter:drop-shadow(0 0 3px #f5a623) drop-shadow(0 0 8px #f5a623)}` };

(async () => {
  fs.mkdirSync(path.join(DIR, "shots"), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 868, height: 485 }, deviceScaleFactor: 2 });
  for (const [name, s] of Object.entries(shots)) {
    await p.setContent(`<style>body{margin:0}${s.hide.join(",")}{display:none}${s.css || ""}</style>` + svg);
    await p.screenshot({ path: path.join(DIR, "shots", name + ".png"), clip: { x: 0, y: 0, width: 868, height: 485 } });
  }
  await b.close();
  console.log(Object.keys(shots).length + " shots in design/kitchen-w1/shots/");
})();
