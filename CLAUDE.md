# Trial & Eclair — Claude Code context

Recipe development and collection app (not a blog). Django REST API + React/TypeScript PWA, served same-origin.

One app, one `frontend/`:

- **Wide screens:** notebook, cork board, cookbooks, references, and the wooden recipe box.
- **Recipe Box** is the phone view of the recipe box (in progress). It is part of this app, not a separate one: same `frontend/`, API, database and login. See `docs/recipe-box/README.md` and `docs/decisions/001-recipe-box-in-frontend.md`.

## Read first

- `README.md` — setup, staging on Render, seed users
- `docs/PRD.md` — product, data model, phase status
- `docs/design/REFERENCE.md` — the one source of truth for how the kitchen and views look and behave (pictures included); it wins over older plates, handoffs and archives
- `docs/recipe-box/README.md` — the mobile front end plan and which docs still apply
- `.cursor/session_log.mdc` — top 3 entries only; honor **Do not redo** and **Resume with**

`docs/recipe-box/agents.md` and `original-*.md` describe the old standalone Supabase plan. Reference only; they do not govern this repo.

## Rules (shared with Cursor)

These always apply:

@.cursor/rules/anti-overeng.mdc
@.cursor/rules/session-context.mdc
@.cursor/rules/sesc-dev-ssdld-appsec.mdc

Read these when the work touches them:

- Any Python: `.cursor/rules/python.mdc`, `.cursor/rules/django.mdc`
- Views, serializers, URLs: `.cursor/rules/api-design.mdc`
- Migrations: `.cursor/rules/migration-safety.mdc`

## Commands

```bash
source .venv/bin/activate
python manage.py runserver          # API on :8000
python manage.py test               # Django tests
cd frontend && npm run dev          # PWA on :5173 (proxies /api and /media)
cd frontend && npm run build        # typecheck + build
cd frontend && npm run test:e2e     # Playwright
```

## Working agreements

- Every piece of work is a Task issue first (`.github/ISSUE_TEMPLATE/task.md`: Goal, Owned paths, Tests to write first, Done when). Stay inside its Owned paths.
- Done means tests pass and the task's "done when" is met. For the build, several tasks may run in a row in one session ([decision 006](docs/decisions/006-build-without-pr-review.md)).
- Claude merges its own PRs into `staging-render` (squash) once backend, frontend and e2e pass, and the small Dependabot updates the same way. Ari only looks at the design checkpoints in decision 006.
- Plan before code on anything non-trivial; ask when unsure.
- Push your branch before a session ends; unpushed commits are invisible to the next session. Before building on a "final" design, check the base branch actually contains it.
- Branch from `staging-render` and open PRs into it. Don't merge `staging-render` into `main` unless the owner asks.
- Keep the PWA same-origin with the API (session cookies). No separate frontend host.
- Never run `load_recipe_seed --force` against a shared URL. `load_starter_recipes` is safe anywhere.
- API errors use the one shape in README "API errors": raise `config.exceptions.UserFacingError` subclasses, never put exception text in a response, and read errors on the frontend only through `toApiError`.
- At the end of a session, add an entry to `.cursor/session_log.mdc` and update `README.md` / `docs/PRD.md` status if a phase changed. If an endpoint or field changed, update the README API tables too.
- In GitHub Actions on issue N: if a `claude/issue-N-*` branch already exists (`git ls-remote --heads origin 'claude/issue-N-*'`), continue the newest one instead of starting over: `git fetch origin <branch>:<branch>`, `git switch <branch>`, and push to that branch by name. Run `python manage.py test` and `npm --prefix frontend run build` (plus `npm --prefix frontend run test:e2e` if the UI changed) before every push.
- **Design pictures and decisions (added 2026-12-06 after golden hour was lost twice):**
  - Every picture Ari sends or marks is saved in the repo in the same turn: the step's `refs/` folder (for Wave 1, `design/kitchen-w1/refs/`), named with the date, listed in that folder's `README.md` with Ari's words quoted exactly. Mocks she rejects go in `refs/rejected/` with her words on why. A chat-only picture is lost when the session ends.
  - In plan notes, keep **Ari said** (quoted, with the saved picture) apart from **Claude's reading** (labelled as such). A reading becomes a decision only after Ari confirms it.
  - End each design round with a read-back: show Ari the decision as written, with its picture, and get her yes before the session ends.
  - Before drawing, check the notes against the saved pictures. If they disagree, or the numbers don't fit together, stop and ask; don't pick one.
- Decisions go in `docs/decisions/NNN-short-name.md` (Context, Options, Decision, Consequences, Revisit when).
