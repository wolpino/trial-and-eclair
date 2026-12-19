# Design reference: what is final

Written 2026-11-21. **This is the one source of truth for how things look and behave.** If a file, an old plate, a handoff or a memory says something different, this page wins. If the build doesn't match the pictures here, the build is wrong.

History (every version, every option Ari turned down) is in the archives listed at the bottom. Don't read them to decide anything; read them only to answer "why".

## What is final, per surface

| Surface | Final version | Picture | Source |
|---|---|---|---|
| **Kitchen drawing, wide screens** | **Wave 1 trace**, adopted 2026-11-21 (replaces the v17 drawing); Figma finish approved 2026-12-10 (FIGMA-PLAN step 8); prep script done 2026-12-10 (#182; Ari looked at the shots: "Looks right") | [source.png](../../design/kitchen-w1/source.png) | `design/kitchen-w1/source.svg` (Ari's Figma export with named layers; never edit by hand) → `prep.cjs` → `kitchen.svg` (what the app uses) |
| **Kitchen behaviour** | Plate XII v17, signed off 2026-11-20: what each object does is unchanged | below | `design/plate-xii/sections/005-traced.html`. Page: https://claude.ai/artifact/JpRfR1F4DZCy9ctDCezeZj |
| **Open views** (recipe box, notebook, ideas, whiteboard, sign in, account, front page, not found) | Plate XI v2, signed off 2026-11-17, carried as drawn | Plate XI page: https://claude.ai/artifact/8eaxCBnwujNi1zg945oDBL | `design/plate-xi/sections/` |
| **Library view** (`/library`) | Phone Plate v5: one page, cookbook spines on top, reference cards below | [lib_main.png](../../design/phone/shots/v5/lib_main.png) | `design/phone/sections/06-library.html` |
| **Phone kitchen** | Phone Plate v5, signed off 2026-11-21 | [pk_day.png](../../design/phone/shots/v5/pk_day.png), [pk_eve.png](../../design/phone/shots/v5/pk_eve.png) | `design/phone/`. Page: https://claude.ai/artifact/8tvBLbfxEsEL48AzuMNeGy |
| **Mark** | Eclair G | Mark Plate: https://claude.ai/artifact/5baLfL52D5X1pNYCdNgS6F | `design/brand/base/mark.js` |
| **Colours, fonts** | Brand Sheet v4 | https://claude.ai/artifact/L3p52UdPaAsUBAa77J3gmi | `design/brand/` |

Where Plate XI or the phone plate shows the **kitchen itself**, the Wave 1 drawing replaces it. The phone plate is the guide for **layout** on a phone; for how any shared object **looks** (crystal, bottles, journals, eclairs), the Wave 1 drawing wins. Evening is Wave 1's own (`evening light`, FIGMA-PLAN step 5). Rainbows are parked (2026-12-05); when they come back they follow Ari's own pictures in `design/kitchen-w1/refs/` (below), not v17's. Plate XI's fridge, "Recently" list, floor and drawer-stack recipe log are gone.

## The kitchen drawing (Wave 1 trace)

![Wave 1 kitchen](../../design/kitchen-w1/source.png)

Same room, objects and places as v17, redrawn by Ari in one style. `source.svg` is 868 × 485, about 940 KB, 1,334 paths, with no filters, images or live text (export approved 2026-12-10; `source.png` is its day view at 2×, evening light and eclair 3's bites hidden). Each object is a named layer: `box`, `notebook`, `journals` (with `Trial`), `ideas` (with `Ideas`), `whiteboard` (with `Next up`), `library` (with `THE LIBRARY`), `clipboard` (with `Kitchen log`), `cupboard`, `jar labels`, `RECIPES`, `mixer`, `crystal`, `rack`, `window`, `cabinets`, `counter`, `wall`. Eclair pieces are named `eclair 1`, `eclair 2` and `eclair 3`.

Changes from v17's look: one "Trial" composition book (not a "Trials" stack), no sunbeam (removed 2026-11-24, see below), a hanging crystal mobile (kept, Ari 2026-11-21), no rainbows for now (parked 2026-12-05, see below).

**Ari's Figma pass is done (approved 2026-12-10).** `source.svg` and `source.png` are the final export. Steps 1, 2, 3 and 5 below are done in the drawing itself (FIGMA-PLAN steps 1–4; checked against `source.svg` 2026-12-10). The export also has `evening light` (Multiply/Screen), `eclair 3 bite 1` and `bite 2`, all visible: the script and the code decide what shows.

**The prep script** (`design/kitchen-w1/prep.cjs`, done 2026-12-10, #182) turns `source.svg` into `kitchen.svg` and `hit-areas.json`. Run `node design/kitchen-w1/prep.cjs`, then `node design/kitchen-w1/check.cjs` (checks objects, layers, colours, and a pixel diff against `source.svg`: 0 pixels differ) and `node design/kitchen-w1/shots.cjs` (pictures below).

- [x] 1. Fragments and loose paths into their object's layer: **done in the drawing.** The script also moves the four `counter — residual` pieces, `counter back edge (from box outline)` and the `box shadow` under them from the box layer to the counter, so the box's glow and hit area are the box only (picture unchanged).
- [x] 2. Shared outlines cut at the object edge: **done in the drawing** (each object has its own copy, cut to its shape).
- [x] 3. Window glass in one `glass` group: **done in the drawing** (25 pieces).
- [x] 4. Colours that may change → CSS variables, one table (`COLOURS` in `prep.cjs`). **Each variable falls back to Ari's own drawn colour** (Ari, 2026-12-10: "Drawing's own colours"), so the kitchen looks the same until a page sets one:
  - cabinets and cupboard: `--cab-light` `#729758`, `--cab` `#53783D`, `--cab-shade` `#435834`, `--cab-dark` `#3D4F2E`
  - wall (wall layer, the strip beside the window frame, the evening layer's wall patch): `--wall` `#F5E5C4`
  - box only (the library's blue spines keep theirs): `--blue-light` `#6377A0`, `--blue` `#3C5789`, `--blue-dark` `#283664`
  - window frame only (not glass, bottles, sill shadow or ink outlines): one variable per drawn shade, `--trim-<hex>` (35 shades, e.g. `--trim-835433`)
  - The single colours in "Rules that apply everywhere" below (`#5e8c3a`, `#F6E9CB`, `#3F5F9D`, `#7A4E2D`) were v17's; Wave 1 starts from the drawing's colours instead.
- [x] 5. Eclairs on their own layers, rack whole behind them: **done in the drawing** (checked: [rack-empty.png](../../design/kitchen-w1/shots/rack-empty.png)).
- 6. (Dropped 2026-11-24: the sunbeam is removed from the drawing in Figma step 5.)
- [x] 7. `data-obj="<name>"` on each of the 18 object layers (names exactly as listed above, with spaces: `eclair 1`). `data-layer` (and the same `id`) on what code shows or hides: `evening light`, `glass`, `eclair 3 bite 1`, `eclair 3 bite 2`, and an empty `rainbows` slot above the objects, under the evening light. Each object's cast shadow has `data-part="shadow"`. Figma's garbled em dashes in ids are fixed.
- [x] Night frame (Ari, 2026-12-10: two strips "look like light from the wrong source… they should be the same color as the frame"): 28 window-frame pieces lie inside the glass outline, which the night shade leaves unshaded. `prep.cjs` finds them and adds a copy of each right above it, `data-part="night"`, in the shade's `#6B7BB8` Multiply, clipped to the glass shapes. **Code shows `[data-part="night"]` whenever it shows `evening light`.** Day view unchanged (0 px).

**Wave 1 hit areas** (from each object group's box without its cast shadow, in the drawing's 868 × 485 units, x y w h; `hit-areas.json` is the source, re-made by `prep.cjs`):

| Object | Hit area | Object | Hit area |
|---|---|---|---|
| box | 41, 238, 149, 144 | clipboard | 49, 10, 64, 108 |
| notebook | 188, 317, 227, 89 | rack | 678, 349, 154, 38 |
| journals | 423, 327, 85, 56 | eclair 1 / 2 / 3 | 696, 342, 42, 36 / 732, 342, 44, 35 / 769, 342, 42, 34 |
| ideas | 189, 165, 248, 164 | mixer | 504, 227, 163, 150 |
| whiteboard | 445, 165, 135, 160 | window | 683, 53, 185, 241 |
| library | 405, 0, 245, 162 | crystal | 786, 68, 34, 142 |

These are boxes, so some overlap (the whiteboard reaches under the mixer's head; notebook and journals touch). The mixer sits on top and wins (answered 2026-12-04).

**Pictures from `kitchen.svg`** (`design/kitchen-w1/shots/`; the glow is a stand-in drop-shadow to show each object's own outline, the real one is built in #180):

| Day | Evening (`evening light`, the frame's night copies and the navy glass shown) |
|---|---|
| ![day](../../design/kitchen-w1/shots/day.png) | ![evening](../../design/kitchen-w1/shots/evening.png) |
| Eclair 3 bitten twice | Rack empty |
| ![bitten twice](../../design/kitchen-w1/shots/eclair-3-bitten-twice.png) | ![rack empty](../../design/kitchen-w1/shots/rack-empty.png) |
| Recolour test (loud test colours: what `--cab`, `--wall`, `--blue` reach) | Box glowing |
| ![recolour test](../../design/kitchen-w1/shots/recolour-test.png) | ![box glow](../../design/kitchen-w1/shots/glow-box.png) |

Each glowing object: [notebook](../../design/kitchen-w1/shots/glow-notebook.png), [journals](../../design/kitchen-w1/shots/glow-journals.png), [ideas](../../design/kitchen-w1/shots/glow-ideas.png), [whiteboard](../../design/kitchen-w1/shots/glow-whiteboard.png), [library](../../design/kitchen-w1/shots/glow-library.png), [clipboard](../../design/kitchen-w1/shots/glow-clipboard.png), [rack](../../design/kitchen-w1/shots/glow-rack.png). Pixel diff against `source.svg`: [diff.png](../../design/kitchen-w1/shots/diff.png).

### Making the kitchen swappable (rules for any future redraw)
A new drawing drops in if: each object is its own named layer, using the names above; each object's outline is inside its own layer (no outline shared across objects); the wall and counter are complete behind objects; each eclair is its own layer; colours you may change are flat fills in their own layers; words are outlined in their own layers; the window glass is its own layer; the canvas stays about 868 × 485 with no images, blurs or filters; and it is exported from Figma with "Include id attribute" on. Then only `prep.cjs` changes (its `OBJECTS`, `LAYERS` and `COLOURS` lists), and the React code finds everything by name.

## Kitchen behaviour (from Plate XII v17)

The pictures below are the v17 drawing. Use them for **behaviour** (evening, what's clickable); for looks, the Wave 1 picture above wins.

Day (morning):

![v17 kitchen, morning](../../design/plate-xii/shots/v17/tk_a.png)

Evening:

![v17 kitchen, evening](../../design/plate-xii/shots/v17/tk_eve.png)

Close-ups, with Ari's captions:

![v17 close-ups](../../design/plate-xii/shots/v17/tk_zooms.png)

Buttons (red boxes = where you can point and click):

![v17 hit areas](../../design/plate-xii/shots/v17/tk_hit.png)

### Each object: what it is and what it does

The hit-area numbers below are **v17 coordinates only** (`viewBox="6 -39 856 479"`) and don't fit the Wave 1 drawing. For Wave 1, hit areas come from each object group's bounding box (prep step 7). The numbers stay here only to show roughly what each area covers.

| Object | Looks like | Pointing at it | Clicking it | Hit area (x, y, w, h) |
|---|---|---|---|---|
| Recipe box | Blue 3 tin box, lid open, tabs A–F, G–M, N–S, T–Z, RECIPES on the front | amber glow from behind | opens the recipe box, `/box/<recipe>` | 30, 205, 160, 160 |
| Open notebook | spiral notebook open on the counter, coloured tabs, pencil, red ribbon | amber glow | opens the Trials notebook, `/notebook/...` (home cooks and guests get the read-only sample) | 221, 308, 203, 68 |
| Cork board | "Ideas" note, sticky notes, four pastry photos | amber glow | opens the idea board, `/ideas` (sample for home cooks) | 188, 130, 258, 174 |
| Whiteboard | "Next up" in red marker, marker on the tray | amber glow | opens the whiteboard, `/whiteboard` | 452, 130, 140, 170 |
| Library shelf | two rows of books (some blue spines), "THE LIBRARY" plaque | amber glow on the whole shelf | opens the Library, `/library` | 410, -39, 256, 159 |
| Clipboard | "Kitchen log" sheet on the inside of the open cupboard door | amber glow | opens the recipe log, `/log` | 46, -34, 66, 131 |
| Eclair rack | three chocolate eclairs on a wire rack, under the window | amber glow | each click: one taken, two taken, a bite, another bite, gone. A reload puts them back. Nothing is saved | 694, 312, 166, 56 |
| Crystal mobile | Wave 1: four crystals hanging from one hook in the window (v17: one faceted ball) | (no glow) | each crystal spins a little out of step. No swinging for now (Ari 2026-12-05): the mobile doesn't sway and the rainbows don't move. With reduced motion, nothing moves | v17: 806, 28, 32, 124 |
| Rainbows | **Parked (Ari 2026-12-05): none in Wave 1 for now.** When they come back: a separate 868 × 484 layer over the kitchen, three sets per time of day. No sunbeam | not clickable | when back: cross-fade with the device clock: morning, midday, afternoon; **none in the evening** | none |
| Golden hour | **Parked (Ari 2026-12-10): none in Wave 1 for now**, with the rainbows (PLAN.md Later list). When it comes back: drawn layers (`golden hour`): a warm see-through overlay with long shadows and light from the top of the window frame across the wall and cork board; no beam from the window down across the whiteboard (Ari, 2026-11-24). **Shape still open (2026-12-06):** the corner band, the G1/G2 wedge, the thin wedge and the traced band are all rejected; see `design/kitchen-w1/refs/README.md` | | when back: from 4 pm to 8 pm local time | none |
| Night (evening) | drawn layer `evening light`: the room in blue shade except one clean pool of warm light from under the cupboard and library down to the counter (no rings), with a bright line under the cabinets the same width as the pool; code turns the window glass navy: panes `#26324F`, the few lighter pieces `#303D5C` (Ari's pick C, 2026-12-10, read back and confirmed: "Yes, that's right"; [mocks](../../design/kitchen-w1/mocks/night-glass/README.md)), and shows the frame's night copies (`data-part="night"`) with the evening light | | from 8 pm local time | none |
| Open pantry cupboard | wood inside, labelled jars: Flour, Sugar, Cocoa, Oats, Pecans, Salt | not clickable | none | none |
| "Trial" journal | one composition book beside the notebook, "Trial" label (Wave 1; v17 had a "Trials" stack) | amber glow | opens the notebook, like the open notebook (Ari 2026-12-04; "needs to be clickable", 2026-12-19) | 423, 327, 85, 56 |
| Mixer, bottles | buttercup stand mixer; sill bottles: green decanter, amber, cobalt | not clickable | none | none |

### Rules that apply everywhere in the kitchen
- **Pointing = amber glow from behind the object, nothing else.** No rise, lift, press, scale or wobble. Keyboard focus shows the same glow.
- Every clickable object is a real button over the drawing, with a label a screen reader reads ("Open the recipe box").
- Every open view has its own web address; Back returns to `/kitchen` (decision 005).
- Colours are CSS variables on the kitchen: `--cab` cabinets, `--wall`, `--blue` box, `--trim` window frame. In Wave 1 they start at the drawing's own colours, with light and dark shades (see prep step 4 above; v17's single values were `#5e8c3a`, `#F6E9CB`, `#3F5F9D`, `#7A4E2D`). Cooks may later recolour cabinets and wall; the box colour is fixed.
- The drawing is Ari's trace. New pieces must match its thick, wobbly dark outline and flat two-tone colour.

### Gone for good (if you see one of these, it came from an old file)
"Baking log" · flour bag and rolling pin · an eclair on a plate, or eclairs anywhere but the rack under the window · bottle trio B1, decanter pair B2 · fridge and "Recently" · box and mixer swapped · lifting or pressing objects on point.

### Leftovers in the v17 source (not part of the design; moot once Wave 1 replaces it)
These are still inside `traced/add.cjs` and `kitchen.svg` but never shown. They don't change the picture; they are just weight and confusion.
- Flour and rolling pin paths are still in the SVG, painted over by a wall patch (`data-obj="flour"`, `"pin"`, `data-var="tidy-1"`).
- One-value switches `sill-3` and `tidy-1`; the page's `press` class has no style at all.
- `add.cjs` still defines the losing bottles (`BOTTLES`) and crystals (`CRYSTALS`, kept for the Later list).

### Answered 2026-12-04
- **The TRIALS journal opens the notebook too** (Ari: yes), like the open notebook.
- **Trim the whiteboard's hit area** so it doesn't reach over the mixer's head (Ari: yes). With hit areas taken from shapes, the mixer sits on top and wins.
- **Ari's kitchen pictures are the look references** (drawn 2026-11-21, saved 2026-12-04 in `design/kitchen-w1/refs/`): `day-no-rainbows`, `day-rainbows-1`, `day-rainbows-2`, `golden-no-rainbows`, `golden-rainbows`, `evening` (out of date for the window: it still shows light coming in, which it shouldn't at night, Ari 2026-12-10). Rainbows: many small, thin slivers scattered near the window and fanning out from it, not v17's arcs and beams; the golden one adds one big arc. Wall only was the rule until 2026-12-05; Ari then went back to the original plan, so rainbows also land on objects as in the pictures (see the Rainbows bullet).
### Answered 2026-11-21
- **Crystal mobile: keep it.** The Wave 1 mobile replaces v17's single crystal; the rainbows still come from it.
- **Clicking the mobile:** one button covers the whole mobile ("Turn the crystal mobile"). Each crystal (its own sublayer) does v17's spin, slightly out of step with the others. **Swinging is on hold (Ari 2026-12-05):** the whole-mobile sway from its hook (2026-11-22) and the rainbows swinging with it are off until Ari brings them back. With reduced motion, nothing moves.
- **Rainbows: parked (Ari 2026-12-05).** Drawing them in Figma wasn't working, so Wave 1 ships without them; the plan below is kept for when they come back (PLAN.md Later list). The kitchen and test piece don't depend on them: keep an empty slot for a rainbow layer above the objects. Cheapest way back: a separate `rainbows.svg` at 868 × 484 laid over the kitchen in code, so the kitchen drawing isn't re-exported.
- **Rainbows, the plan when they come back (2026-11-22, revised 2026-12-05): drawn by Ari as layers, one set per time of day**: `rainbows-am`, `rainbows-noon`, `rainbows-pm`, placed differently for each time of day. They are see-through colour bands and a few flecks in one `rainbows` group above the objects (below the window, crystal and evening light). **Where (Ari 2026-12-05, replacing wall only):** the visible wall, a band across the whiteboard, curved glints on the mixer bowl; the golden-hour set (`rainbows-pm`) also scatters over the idea board and bookshelf. Not on the window glass or the counter. Each sliver is drawn only where its surface shows. Blur or not: Ari's choice in `design/kitchen-w1/STEP6-BRIEF.md`. Code cross-fades them and hides them in the evening; they don't swing (on hold). The group never catches clicks. Their look comes from Ari's pictures in `design/kitchen-w1/refs/` (see Answered 2026-12-04); v17's code rainbows are retired.
- **Sunbeam: none (Ari, 2026-11-24).** Three time-of-day beams were mocked up, but so little wall shows between the objects that they barely differed, and a beam would really move much more through the day. The beam that was baked into the wall art is removed, and there are no `sunbeam-*` layers. The rainbows carry the time of day; they come from the sun on the crystal, so they don't need a beam beside them (v17 had none). This replaces the 2026-11-22 answer (one beam per time of day).
- **Rough labels (jars, "Trial"): Ari redraws them in Figma.**
- **Labels, 2026-11-22: all of them get clean lettering** in v17's italic style: the six jars (Flour, Sugar, Cocoa; Oats, Pecans, Salt), "Trial", "Kitchen log", "Ideas", "Next up", "RECIPES", "THE LIBRARY".
- **Golden hour: parked 2026-12-10 (Ari)**, with the rainbows; Wave 1 ships without it. The notes below are for when it comes back. **(2026-11-22): starts at 4 pm local time** and runs until night (8 pm). 2026-11-24 (Ari, from her own pictures): not just one overlay. It keeps the long shadows and the band of light from the window across the wall and cork board, but not the beam from the window down across the whiteboard. The shape is still open (2026-12-06): every version so far is rejected, listed with Ari's words in `design/kitchen-w1/refs/README.md`. Drawn in Figma step 7.
- **Night (2026-11-24): from 8 pm local time.** The light comes from under the cabinets (option N1 of the mocks). The blue shade is drawn in Figma with the pool cut out, so the pool keeps the room's own colours, warmed; the bright under-cabinet line stops where the pool does. Ari also wants a **"lights on" option at night**, for working late: the room back to near-day colours, slightly warm, window still dark night blue (mocked, not drawn yet).
- **Clipboard (2026-11-22): no nail and string;** it sits a little higher, inside the open door, so the door could close.
- The Figma work and its progress are tracked in `design/kitchen-w1/FIGMA-PLAN.md`.

## How the v17 kitchen was built (reference until Wave 1's `prep.cjs` exists)
```bash
cd design/plate-xii && node traced/clean.cjs      # writes traced/kitchen.svg (deterministic, ~2 MB)
node build.cjs                                     # the plate page, dist/index.html, to check by eye
```
The switchable parts of `kitchen.svg` are `<g data-var>` groups: `ecl-0` to `ecl-5` (rack states) and `sun-am`, `sun-noon`, `sun-pm`, `sun-eve`. Glow halos are `g[data-halo~="<object>"]`, shown with class `lit`. Object groups are `g[data-obj="<object>"]`. The page script in `sections/005-traced.html` is the working example of all of it.

## Archives (history, don't build from these)
- Every handoff prompt up to 2026-11-21: `.cursor/handoffs/archive/NEXT-2026-11-21-plates.md`
- The plate-by-plate plan (Plates X to XII, every version): `docs/design/archive/PLAN-2026-11-21-plates.md`
- The test piece first built by mistake on the v10 kitchen: local branch `archive/issue-180-v10-attempt`
- Every kitchen picture in order: https://claude.ai/artifact/E4xdK2o9H9iYMPpM8M7Juw
