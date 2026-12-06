# Step 6 brief: rainbows

What has to exist in Figma when step 6 is done. Ari draws it (by hand or with a Figma agent); Claude checks the export afterwards. Paste the "Prompt" section into a Figma agent as it is, or use it as a checklist.

Look references: `design/kitchen-w1/refs/day-rainbows-1.webp`, `day-rainbows-2.webp`, `golden-rainbows.webp` (and the `no-rainbows` pictures for the same scene without them). The full-size JPGs are also in the Figma file, on the page `step 6 refs` (`155:2`, images locked, added 2026-12-05), so a Figma agent can see them. Claude's mocks were not close enough and are dropped.

Changed 2026-12-05 (Ari): the wall-only rule is gone. Rainbows also land on the mixer bowl and across the whiteboard, and the golden set scatters over the idea board and bookshelf, as in her pictures. Nothing swings for now (neither the rainbows nor the crystal mobile), so the rainbows are still pictures that only cross-fade.

## Prompt

> You're working in the Figma file "kitchen": https://www.figma.com/design/rLs6mufI8lyTcrEvitPSMx/kitchen. Add rainbow light to the kitchen, one set for each time of day. Match the look of the reference pictures on the page `step 6 refs` in this file: `day-rainbows-1`, `day-rainbows-2` and `golden-rainbows`, each next to the same scene without rainbows. They are 868 × 484, the same size as the drawing, so positions carry over 1:1: a sliver at a spot in a picture goes at the same spot in the drawing. Don't change that page.
>
> **Where things are**
> - The drawing is the group `1:2` (868 × 484.5 at x 0, y 0). Inside it, the scene is `1:5`. Its children are object layers, back to front: `wall` (`1:6`), `counter`, `cabinets`, `cupboard`, `library` (the bookshelf), `clipboard`, `ideas` (the idea board), `whiteboard`, `rack`, `notebook`, `journals`, `box`, `mixer`, `eclair 1`–`3`, `eclair 3 bite 1`, `eclair 3 bite 2`, `window`, `crystal`, `evening light`.
> - `evening light` (the last layer) is visible, so the canvas shows the night view. Hide it while you work and turn it back on before you finish. The two bite layers are also visible on top of eclair 3; leave them as they are.
> - The crystal mobile (`crystal`, `1:1297`) hangs from a hook at about x 803, y 68, with four crystals between y 128 and y 210, x 786–820. The rainbows come from these crystals.
>
> **What to make**
> 1. First, duplicate the drawing to a new page called `backup before step 6`.
> 2. In the scene `1:5`, add one group named exactly `rainbows`. Put it directly above `eclair 3 bite 2` and below `window`, so it sits in front of every object except the window, the crystal and the evening light. Inside it, add three groups named exactly `rainbows-am`, `rainbows-noon` and `rainbows-pm` (no other characters, no em dashes).
> 3. Each group is one time of day's rainbows, in different places as the sun moves. `rainbows-pm` is the golden-hour set (4 pm until evening) and follows `golden-rainbows`. [Ari: say which of `day-rainbows-1` and `day-rainbows-2` is morning and which is midday.]
> 4. Where rainbows can land:
>    - **The wall**, where it shows: above the window (x 650–868, y 0–58), the column between the whiteboard/mixer and the window (x 585–690, y 160–330), under the window sill (x 640–868, y 285–338), the strip under the cupboards and library (x 0–650, y 155–178), the left end beside the recipe box (x 0–190, y 178–330).
>    - **The whiteboard face:** a band of colour across it.
>    - **The mixer bowl:** small slivers and glints bent to follow the bowl's round shape, as a reflection off metal.
>    - **Golden set only (`rainbows-pm`):** also scattered over the idea board and the bookshelf, as in `golden-rainbows`.
>    - Not on the window glass or the counter.
> 5. Because `rainbows` sits in front of the objects, nothing hides a rainbow for you. Draw each sliver only where its surface actually shows: cut it at the edge of the whiteboard, the bowl, the board or the shelf, and stop it where another object is in front (for example, where the mixer covers the whiteboard).
> 6. **Allowed:** vector shapes (paths, rectangles, ellipses) with solid fills, fill opacity and layer opacity, and normal or Screen blending. **Not allowed:** images, gradients, layer blur or background blur, drop shadows or other effects, masks. [Ari: decide the blur question below before starting.]
> 7. Keep every rainbow layer visible. Code shows one set at a time; Figma must export all three.
> 8. Don't move, resize or restyle anything else. The drawing must stay 868 × 484.5 at 0, 0.
>
> **When done:** turn `evening light` back on, then tell me the node ids of `rainbows` and the three sets, and how many shapes each set holds.

## Decision for Ari before drawing: softness

The pictures' slivers are soft-edged. The rule since step 1 is "flat shapes and transparency only, no blurs or filters". A Figma layer blur exports as an SVG filter, which is slower to draw in the browser, more so on phones and during the cross-fade.

- **A. Keep the rule:** soften with layered see-through shapes: a wide, faint shape under a narrow, stronger one.
- **B. Allow a small layer blur on the three rainbow sets only:** the closest to the pictures. Claude checks the speed in the test piece (issue #180); if it's slow, the prep script can swap the blur for option A.

## Checks Claude runs on the export

Export with "Include id attribute" on, as before, into `~/Downloads`. Claude then checks:
- `rainbows` sits in the scene between `eclair 3 bite 2` and `window`, holds the three sets with exact names, and nothing else changed.
- Each set alone, all three together, and rainbows off. With rainbows off, the picture matches the step 5 export exactly.
- No sliver lands on the window glass or the counter, or on top of an object that's in front of its surface. Only `rainbows-pm` touches the idea board and bookshelf.
- For the test piece (#180): the `rainbows` group must not catch clicks, since it sits over the mixer and whiteboard.
