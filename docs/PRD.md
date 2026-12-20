# Trial and Eclair — Product Requirements Document

**Version:** 1.6  
**Status:** Approved — Phases 0–4 complete; **Phase UI complete**; **UI polish complete**; **2.0 frame milestones 1–3 built on `staging-render`**; **kitchen home designed (Plates XI and XII signed off), not built**  
**Last updated:** November 2026

> **Doc maintenance:** At the end of each phase, update this file and [README.md](../README.md): phase status table, shipped scope, API/frontend notes, and open items.

---

## 1. Product vision

**Trial and Eclair** is a recipe **development and collection** app for mobile and desktop web.

Users iterate on recipes with tracked versions, publish finished work, optionally attach a short story and photo, and organize published recipes into shareable cookbooks. Cookbooks are the collections: each entry keeps the version it was given until someone re-releases it. A personal recipe box holds home-cook cards and is also available to developers. Viewers read published content without an account. A published recipe has its own `/r/{slug}` link and does not need a cookbook.

### Design principles

- **Usability first** — easy to edit, enjoyable to use; physical metaphors (cork board, index cards, lab notebook)
- **Mobile + desktop** — responsive; important views include recipe card and full-screen landscape on tablet
- **Iterative build** — ship in phases; no rush to production
- **Theme-ready UI** — color themes and fonts are user-configurable; components use CSS semantic tokens only (no hardcoded palette in UI code)

### Explicit non-goals

- Blog platform (scheduling, categories, RSS, comments)
- Social network / following / recipe marketplace
- Admin dashboard for site moderation (cork board is the developer workspace)
- Usage caps on free tier (for now; hooks exist for later)
- Challenges and glossaries (roadmap)
- Voice control for hands-free development (roadmap)

---

## 2. Personas and tiers

Three personas. **Home Cook** and **Recipe Developer** are **separate roles** with different feature access — not UI modes on one account.

| | Home Cook (free) | Developer (paid) | Viewer |
|---|------------------|------------------|--------|
| **Price** | Free | Paid subscription (14-day free trial) | — |
| **Primary UI** | Recipe box (A–Z index cards) | Lab notebook + cork board (ideas) | Public pages |
| **Organization** | Recipe box only, A–Z | Ideas, cookbooks, version history | — |
| **Recipes** | Manual entry, import | Versioning, test sessions | Read only |
| **Publish** | No | Recipes + cookbooks + story/photo | — |
| **Fork others' recipes** | → recipe box | → development track | — |
| **Library** (references; cookbooks you save) | Yes (account required) | Yes, plus the cookbooks you publish | — |

### Auth model

Two layers:

1. **Role** (`home_cook` | `developer`) — entity and route access
2. **Plan/tier** (free | paid) — feature gates (publish, versioning, cookbooks); no usage caps initially

**Upgrade:** Same account; recipe box recipes stay; user gains developer features without forced migration.

**Trial:** 14-day free developer trial via `POST /api/v1/auth/start-trial/` (once per account). Stripe (or similar) before first paid signup in production. Schema: `trial_ends_at`, `subscription_status`.

---

## 3. User stories

### Recipe Developer (paid)

1. Log in and see a **cork board** of pinned ideas (in progress / research)
2. Save recipe ideas **without** creating a full recipe (title required, optional image)
3. Create a recipe from an idea or from scratch
4. **Save a new version** when adjusting ingredients (prior versions preserved)
5. Compare two versions side-by-side (ingredient diff + notes)
6. Publish a version; get a shareable link
7. Add optional **story and hero photo** on publish 
8. Group published recipes into a **cookbook** and share the cookbook link
9. Log private **journal entries** (chronological; snapshot at log time; edit/delete)
10. Record **test sessions** with notes and up to 5 photos per session

### Home Cook (free)

1. Log in and see **recipe box** sorted alphabetically
2. Add recipes manually, from URL, photo, or PDF
3. View recipes as **index-card** aesthetic in A–Z order
4. **Fork** a published recipe — editable copy, linked to original
5. Browse the **Library**: the references shelf (cookbooks owned, blogs, chefs, tools); later, saved cookbooks from developers
6. No categories, cookbooks of their own, versioning, or publishing

### Viewer (no account)

1. Open a published recipe link without logging in
2. Read ingredients (left column layout), steps, story, and photo
3. Browse a published cookbook’s recipes
4. See fork lineage on public pages (unless author opts out)

---

## 4. Key product decisions (locked)

| Decision | Resolution |
|----------|------------|
| Data model | Content-type split + normalized ingredient catalog |
| Home cook organization | Recipe box only, alphabetical — no categories |
| Publishing | Developer-only; public on publish; can unpublish |
| Forking | Both tiers; editable copy with a link to the original. The fork outlives the original and its author; lineage then reads "original recipe removed" or "original by a deleted user" |
| Cookbook snapshots | Each entry is a copy of the recipe made at add time and owned by the cookbook; editing, unpublishing or deleting the Lab recipe does not change a cookbook |
| Fork visibility | Lineage on public pages; author can hide via `show_forks` |
| Story | Recipe-attached only on published version |
| Library | The book shelf in the kitchen opens one view, the **Library**, holding a developer's own cookbooks and the references shelf; later also saved cookbooks (see §7). Both tiers; account required |
| Saved cookbooks (later) | Any signed-in cook can save another user's published cookbook. A save is a link to the live published cookbook, not a copy: it leaves the shelf if its author unpublishes or deletes it |
| Recipe journal | Private; editable; deletable; not shareable |
| Public recipe layout | Ingredients in left column ([kraut-kopf style](http://www.kraut-kopf.de/recipe/shepherds-pie/?lang=en)) |
| Ingredients | Global canonical + per-user aliases |
| Units | Standard enum + custom units for developers |
| Measurements | Store as entered; user display preference (metric / imperial / original); no auto-conversion v1 |
| Images | 1 per idea (title required); 5 per test session; 1 hero on publish |
| URL import | Read-only shared cache by URL; fork to edit; source attribution |
| Scan import | Photo/PDF → OCR → editable draft (user-owned) |
| Equipment / substitutions | Per ingredient line + optional version-level equipment notes (Phase 4–5) |
| Free tier limits | None for now |
| Payment pricing | TBD before first paid developer signup (~Phase 3) |
| **Recipe creation** | Ideas optional — lab and recipe box both support direct create (`POST /recipes/`, `POST /recipe-box/`) without an idea |
| **Lab UI** | Single notebook spread + margin tools (version flip, test log, compare/publish overlays) — not index cards, not workflow tabs |
| **Recipe box UI** | In-place index-card editing within the box grid — not a separate editor page |
| **Theming** | CSS custom properties + `ThemeProvider`; user picks color theme + font preset; `localStorage` in Phase UI C1; optional profile sync in C6 |
| **Cork board UI** | Grid of pinned notes (Phase UI C2, last chunk); freeform drag-and-drop canvas deferred (roadmap) |
| **Recipe Box** | The phone view of the home-cook recipe box, inside `frontend/`; still A–Z only ([decision 001](decisions/001-recipe-box-in-frontend.md)). It was a standalone plan until 2026-10-15 |
| **Guest mode** | Save up to 5 box cards before signing up; shared read-only starter cards; developer tier shown as a locked preview ([decision 002](decisions/002-guest-mode.md)) |

---

## 5. Data model

### Architecture choice

**Option C — Content-type split** with **normalized ingredients** (not JSONB-only).

```
ingredients (catalog)          ideas (developer)
ingredient_aliases             development_recipes ──< recipe_versions
                               version_ingredient_lines ──> ingredients
                               recipe_steps, test_sessions
                               cookbooks ──< cookbook_recipes (copied recipe per entry)
                               journal_entries, recipe_forks

collection_recipes (home cook) recipe_box_items (alphabetical)
references, reference_links    url_recipe_imports, source_documents
users (role + plan tier)
```

### Core entities

| Entity | Purpose |
|--------|---------|
| `User` | Role, subscription, trial, measurement preference, `show_forks`; optional `color_theme`, `font_preset` (Phase UI C6) |
| `Ingredient` / `IngredientAlias` | Global catalog + per-user names and default substitutions |
| `Idea` | Cork board item; title required; 1 image; category tag; status |
| `DevelopmentRecipe` | Recipe identity; slug; current + published version pointers |
| `RecipeVersion` | Immutable snapshot; story, hero image, equipment notes |
| `VersionIngredientLine` | Quantity, unit or custom_unit, prep/substitution notes |
| `TestSession` / `TestSessionPhoto` | Bake log; up to 5 photos |
| `JournalEntry` | Private dev timeline with optional version snapshot |
| `Cookbook` / `CookbookRecipe` | Published collection; each entry holds its own copy (`snapshot` JSON) and an optional link back to the Lab recipe |
| `RecipeFork` | Lineage when forking published recipes |
| `CollectionRecipe` / `RecipeBoxItem` | Home cook single-version recipes; A–Z box |
| `Reference` / `ReferenceLink` | Research shelf |
| `SavedCookbook` (later) | A user's save of another user's published cookbook: `user`, `cookbook`, `saved_at`; unique per pair. A link, not a copy. Not built; no migration yet |
| `UrlRecipeImport` | Deduped read-only URL cache |
| `SourceDocument` | Photo/PDF import provenance |

Legacy C# models in `recipes/c# modeling/` informed naming and relationships.

---

## 6. Import and safety

### URL import

1. User submits URL → server fetches (rate-limited, sanitized)
2. Parse → store in `url_recipe_imports` (deduped by normalized URL)
3. User sees read-only view + “Save to box” / “Rework”
4. Same URL = same cached recipe for all users

**Safety:** User-initiated only; strip unsafe HTML; always show attribution; never publish URL import directly — must fork first; respect robots.txt.

### Scan import

Photo/PDF → extract text (Tesseract OCR, `pdftotext`, or plain text) → parse labeled Ingredients/Directions → editable draft owned by user. No shared cache.

### Forking

| Action | Who | Result |
|--------|-----|--------|
| Save to box | Home cook | `collection_recipe` in recipe box |
| Rework | Developer | `development_recipe` + v1 with full versioning |

Original never modified. UI: “Based on [Title] by [Author]”.

---

## 7. Library

The **Library** is the view the kitchen's book shelf opens (Ari, 2026-11-19; name picked 11/19). One view, two parts on the same shelf:

- **Cookbooks:** the developer's own published collections (section 4, "Cookbook snapshots"). Home cooks and guests see the read-only sample.
- **References:** the personal research shelf below.
- **Saved cookbooks (later):** other users' published cookbooks that a cook has saved. They sit on the cookbook part of the shelf beside the cook's own. A save links to the live cookbook and drops off if the author unpublishes or deletes it (`SavedCookbook`, section 5). The first Library leaves room for them; they are not built with it.

Its address is `/library` ([decision 005](decisions/005-web-addresses.md)). The cookbook and reference views drawn in Plate XI stay as the parts inside it. How the two parts sit in one view is drawn with the open views (PLAN.md step 2).

### References

Personal **research shelf** — not recipes, not cookbooks.

Examples: cookbooks you own, blogs you follow, pastry chefs, articles/tools (Kitchn Baking School, etc.).

- **Access:** Home cook and developer (account required)
- **UI:** Phase UI C5 — shelf/spine metaphor; links to ideas or recipe versions
- **Optional links** to ideas or recipe versions (“inspired by…”)

---

## 8. AI (roadmap)

Architecture supports an **agent context layer** — structured data queried via tools, not raw HTML:

- Ingredient ratios across versions
- Test session outcomes
- Reference citations
- Pattern matching across published corpus

Phase 5+: Python sidecar with tools like `get_version_diff`, `scale_recipe`, `suggest_substitution`.

---

## 9. Tech stack

| Layer | Choice |
|-------|--------|
| Backend | Django REST + Python |
| Frontend | React / TypeScript PWA; CSS semantic tokens (`styles/tokens.css`, theme/font presets) |
| Database | Postgres (SQLite local dev) |
| Media | S3 / Cloudflare R2 (local `media/` in dev) |
| Auth | Session cookies + role permissions; Stripe later |
| Staging | Render: one service from `render.yaml`, branch `staging`, `ENVIRONMENT=staging` shows a small label. `main` gets a second service and database only when there is a public URL. Never load the walkthrough seed on either URL |
| Jobs | Celery or Django-Q for URL fetch + OCR (Phase 4+) |

---

## 10. Phased roadmap

| Phase | Scope | Status |
|-------|--------|--------|
| **0** | Full schema, seed export, README | **Complete** |
| **1** | Developer API: auth, ideas, recipes, versions, ingredient lines | **Complete** |
| **2** | Publish + public viewer + React PWA shell | **Complete** |
| **3** | Version diff, cookbooks, home cook tier, journal, reference API, trial/subscription | **Complete** |
| **UI** | Metaphor SPA: theming, lab notebook, recipe box, API UI gaps, cookbooks/references, cork board | **Complete** |
| **UI polish** | Sun & floral default theme, on-paper forms, surface metaphor polish (see `recipes/` refs) | **Complete** |
| **4** | URL/scan import, equipment notes, fork buttons on public pages | **Complete** |
| **5** | PWA offline depth, AI tools, challenges/glossaries | Planned |
| **UI+** | Freeform cork-board canvas (drag layout, optional string links) | Planned (post–Phase UI) |
| **2.0 frame** | Recipe-card login, in-frame navigation, phone list and one notebook page, local walkthrough fixtures, short Playwright pass | **Milestones 1–3** — [milestone plan](milestone-1-2-technical-plan.md) |
| **Recipe Box** | Phone recipe box (lid, A–Z tabs, fan, Card View), guest mode, starter cards, throttles. Plan: [docs/recipe-box/](recipe-box/README.md) | In progress: #41–#45, the phone box design pass (#63), ingredient text (#65) and Card View (#64) shipped; guest and starter-card UI on the phone (#56) in review |
| **Kitchen home** | One kitchen scene as the signed-in home, views open over it, "back to kitchen" ([decision 004](decisions/004-kitchen-home.md), addresses in [005](decisions/005-web-addresses.md)). Drawn as Ari's traced kitchen (Plate XII, signed off 2026-11-20); rules in Appendix A | Designed; not built yet |
| **Saved cookbooks** | Save other users' published cookbooks onto the Library shelf (section 7) | Planned, after the kitchen build |

**MVP (first shippable product):** Phases 0 + 1 + 2 — **complete**. A developer can iterate, publish, and share; a viewer can read published recipes at `/r/{slug}`. Home cook tier and cookbooks are Phase 3+.

### Shipped per phase

**Phase 1 — Developer API**

- Session auth: register, login, logout, `me` (role, trial, subscription fields)
- Ideas CRUD (developer-only, owner-scoped)
- Development recipes: create → v1, edit current version, `save-new-version`, ingredient lines
- Writes locked to `current_version` only

**Phase 2 — Publish + viewer**

- `POST /api/v1/recipes/{id}/publish/` — optional `version_id`, `slug`, `story`, `hero_image`
- `POST /api/v1/recipes/{id}/unpublish/` — hides public page; keeps `published_version` for cookbook snapshots
- `GET /api/v1/public/recipes/{slug}/` — no auth; ingredients, steps, story, hero, fork lineage
- React PWA (`frontend/`): Vite + React Router, public page at `/r/:slug`, ingredients-left layout
- Fork lineage on public pages respects author `show_forks`

**Phase 3 — complete**

- `GET /api/v1/recipes/{id}/compare-versions/?left=&right=` — ingredient + field diff between two versions
- `GET/POST/PATCH/DELETE /api/v1/journal/` — private journal entries; filter by `?recipe=`
- Cookbooks API + `GET /api/v1/public/cookbooks/{slug}/`; PWA `/c/:slug` — each entry shows its own copied recipe in full
- Home cook recipe box: `/api/v1/recipe-box/` — `CollectionRecipe` + A–Z `RecipeBoxItem`; any authenticated user
- Reference library: `/api/v1/references/` + `/links/` to ideas or recipe versions (developer)
- Developer access gated by `User.has_developer_access()` — active/trial subscription; expired trial and expired/cancelled status blocked (`subscription_status=none` allowed for admin-promoted devs until Stripe)
- `POST /api/v1/auth/start-trial/` — home cook starts a 14-day developer trial (once)

**Phase UI — metaphor SPA (complete)**

Implementation order: **C1 → C3 → C4 → C6 → C5 → C2**. All chunks merged to `main` (PR #17, #18).

**UI polish (complete)** — sun & floral kitchen theme; on-paper forms; lab margin metadata and log pages; cork cabinet + note sheet; recipe box lid + A–Z text index; cookbook/reference/public polish.

| Chunk | Scope |
|-------|--------|
| **C1** | CSS tokens, `ThemeProvider`, theme/font picker, component scaffolds (`IndexCard`, `NotebookSpread`, `PinnedNote` stub) |
| **C3** | Lab: composition-notebook spread, ingredients left / steps right, version margin, journal below fold, compare/publish overlays; **New recipe** without idea |
| **C4** | Recipe box: wooden frame, A–Z rail, **in-place index-card edit**; **Add card** without idea |
| **C6** | Steps CRUD, hero upload, ingredient autocomplete, test sessions UI, idea→lab promotion API, optional `color_theme`/`font_preset` on profile |
| **C5** | Cookbook binder, reference shelf, public page polish |
| **C2** | Cork board grid (last): pinned notes, filters, edit drawer, optional promote-to-lab |

**Phase 4 — complete**

- `POST /api/v1/public/recipes/{slug}/fork/` — `save_to_box` or `rework`; home cooks cannot rework
- URL import: JSON-LD Recipe parse, SSRF guards, save to box/lab (never publish the cache)
- Scan import: store `SourceDocument`, fill `extracted_text` (plain text, Tesseract OCR, or `pdftotext`), parse labeled sections into an editable draft
- Public **Save to box** / **Rework**; box and lab import panels
- `PATCH /api/v1/auth/me/` — `show_forks`

**Not yet shipped:** Stripe billing, R2 media in production, freeform cork canvas, measurement conversion.

**Staging deploy (plumbing):** `render.yaml` + Docker image. gunicorn, WhiteNoise, `/healthz`, SPA fallback, secure cookies when `DEBUG=False`. Media on local disk (ephemeral on Render). Do not load walkthrough seed on a public URL. `load_recipe_seed` refuses when the host is public.

---

## 11. Seed data mapping

| Source | Maps to |
|--------|---------|
| WIPWIP tabs | `ideas` + category tags |
| Post ideas sheet | `ideas` + story candidates |
| Cookbooks / Blogs / Chefs tabs | `references` |
| `recipedump.md` | Dev recipe + versions + test sessions |
| `.docx` recipes | Dev or collection recipe after extraction |
| Restaurant/story notes | Stories on published versions |

Export command: `python manage.py export_recipe_seed` → `seed/data/`

---

## 12. Open items

| Item | When to decide |
|------|----------------|
| Payment pricing | Before first paid developer signup (~Phase 3) |
| Home cook photo limit | Phase 3 (likely 1) |
| Free tier usage caps | When needed; schema supports plan gates |
| Voice control | Roadmap |
| Freeform cork-board canvas | Post–Phase UI; `.cursor/plans/corkboard_freeform_canvas.plan.md` |
| Additional color/font presets | After Phase UI C1 token architecture |
| Cookbook re-release (point an entry at a newer version) | Later. Entries stay frozen. Sort order is the only edit today |
| `User.updated_at` | Later. `date_joined` and `last_login` exist |
| Kitchen illustration as the signed-in home | Decided in [decision 004](decisions/004-kitchen-home.md), drawn as Plate XII; not built yet |
| Saved cookbooks: who can save, and a limit | Any signed-in cook, link to the live cookbook. The cook sees who published it, the author is told, no cap on saves (Ari, 2026-12-19, [decision 006](decisions/006-build-without-pr-review.md)). The author sees a save count on their own cookbook, no notifications |
| Kitchen light by place | The light and rainbows follow the device clock. Time zone or location (decision 004 Q16) stays open |
| Second Render service for production (`main`) | When there is a public URL. `staging` uses the current service |
| Voice / dictation | Roadmap |

---

## Appendix A: UI surface design

Visual references: `recipes/` screenshots and photographs — cork board, recipe box, science notebook, **sun & floral kitchen** (windowsill, handwritten cards, dot-grid lab journals).

### Two editing surfaces (do not conflate)

| Surface | Metaphor | Interaction |
|---------|----------|-------------|
| **Recipe box** | Index card in a wooden box | Working card in the **lid**; A–Z letter tabs + title list in the well |
| **Lab** | Composition notebook page | Full **spread** — ingredients left, steps right; version flip in margin; journal, compare, publish as margin tools or overlays (not tabs) |

Lab never uses index-card dimensions. Recipe box never uses notebook spread layout.

On a phone, the lab shows **one notebook page at a time** (ingredients, or steps). The two-page spread is the wide-screen layout. The signed-in home is becoming one kitchen scene ([decision 004](decisions/004-kitchen-home.md)); on a phone it is a simpler, tall kitchen whose recipe box opens the Recipe Box. The recipe box is a title list, then one card filling the screen; the Recipe Box view (#45) replaces this phone layout. Wide screens keep the existing box, cork, binder, and shelf pictures until the kitchen home is built; see "Kitchen home" below. Login and signup are one recipe card for every persona. A developer’s title-only note is an idea on the cork board. A home-cook box card needs a title and at least one ingredient or step. Implementation: [milestone-1-2-technical-plan.md](milestone-1-2-technical-plan.md).

### Kitchen home (Plate XII, signed off 2026-11-20)

The kitchen is Ari's traced drawing and replaces the Plate XI kitchen. Rules that came out of the plates:

- **Library:** the book shelf is one button and opens the Library (section 7), not separate cookbook and reference views.
- **Recipe log:** a clipboard inside the open wall cupboard opens it, not the drawer stack. The drawers are plain.
- **No fridge and no Recently list.** The phone's find list has no Recently chip row either.
- **Pointing is a glow from behind the object only.** No rise, press or other movement.
- **Light follows the cook's clock** (the device clock): rainbows from the window crystal at morning, midday and afternoon angles. In the evening there are none; the window glass goes to dusk and the room dims. Open views always use the day look.
- **Eclair easter egg:** three eclairs cool on a wire rack. Each click takes one and the last is bitten before it goes. A reload puts all three back. Nothing is saved.
- **Colours:** cooks recolour cabinets, wall and backsplash; the box colour is the brand colour and stays fixed.
- **Every object is a real button or link** over the drawing, with a keyboard focus state.

### Lab margin tools

| Tool | Behavior |
|------|----------|
| **Main spread** | Edit current version inline |
| **Version flip** | Margin page numbers v1…vn; past versions read-only; Save new version = next page |
| **Test log** | Journal entries below the spread |
| **Compare** | Overlay or dual-page diff |
| **Publish** | Back-cover overlay (slug, story, hero) |

### Recipe creation paths

| Surface | Direct create | Optional idea path |
|---------|---------------|-------------------|
| **Lab** | New recipe on lab shelf → blank notebook spread (v1) | Promote from cork board |
| **Recipe box** | Add card → new index card, or import URL/scan | Fork public recipe (**Save to box**) |

### Theming

- Semantic CSS variables (`--color-text`, `--surface-cork`, `--surface-paper`, `--font-body`, etc.)
- Hex values only in `styles/themes/*.css` and `styles/fonts/*.css`
- `data-theme` and `data-font` on root; `ThemeProvider` + settings in app shell
- Persistence: `localStorage` (C1); optional `User.color_theme` / `User.font_preset` (C6)

---

## Appendix B: Cork board scope

The cork board **is** the developer idea workspace (not a separate admin dashboard):

- Pinned ideas (title + 1 image)
- Quick capture (pin FAB)
- Status: researching / testing / ready to publish / archived
- Filter by category tag (WIPWIP taxonomy)
- Optional **Promote to lab** — links `promoted_recipe`; not required to create recipes

**Phase UI C2 (grid):** full-bleed cork texture, CSS grid, subtle card rotation, edit drawer.

**Future (UI+):** freeform drag-and-drop board with persisted layout (`board_x`, `board_y`, `rotation`, `z_index` on `Idea`); optional string links between ideas. Desktop board view; mobile stays grid. See `.cursor/plans/corkboard_freeform_canvas.plan.md`.
