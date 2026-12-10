# Night glass mocks (2026-12-10)

**Ari said:** "the evening picture you linked is an old one, it still has light coming through the window, which it shouldn't because it's night time." Then: "make me mocks, they should all be darker than your initital example" (that example was `#86B5D8`, sampled from the old `refs/evening.webp`).

**Claude's mocks** (not decided yet): the evening view of `kitchen.svg`, with only the `glass` group recoloured. The drawn glass has two colours, `#F6F9EF` for most pieces and `#EFFBFC` for a few lighter ones (the lower panes), and each option keeps that small step.

| | Option | Panes | Lighter pieces |
|---|---|---|---|
| A | dusk blue | `#5E7FA8` | `#6A8BB3` |
| B | deep blue | `#3E5680` | `#4A628C` |
| C | navy | `#26324F` | `#303D5C` |
| D | slate (v17's dusk glass) | `#4B5578` | `#56618A` |

![compare](compare.png)

Full views: [A](A.png), [B](B.png), [C](C.png), [D](D.png). Re-make with `node design/kitchen-w1/mocks/night-glass/make.cjs`.

**Ari's pick (2026-12-10): C, navy.** Ari: "c is good, but there are still two lines that look like light from the wrong source. in the top right window pane, there is a tan strip on the edge of the frame, on the glass side, of the top of the pane. there is also incorrect coloring behind the crystal on the slight right of middle part of the frame. they should be the same color as the frame"

**Fixed after Ari's note (2026-12-10):** both spots were window-frame pieces inside the glass outline, which the night shade leaves unshaded. `prep.cjs` now adds night copies of them (28 pieces, `data-part="night"`), shaded like the rest of the frame. The same fix also caught small slivers by the green bottle's base and the left side of the frame.

![C before and after](C-before-after.png)

Full view: [C2.png](C2.png).

**Read-back confirmed (2026-12-10).** Ari: "Yes, that's right".
