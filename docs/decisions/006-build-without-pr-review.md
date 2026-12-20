# 006: Finish the build without Ari reviewing PRs

Date: 2026-12-19. Ari answered each point in chat; her words are quoted.

## Context
The design is finished and the test piece (#180, PR #197) is merged. What is left is the Build list in `docs/design/PLAN.md`. Ari: "I don't want to review prs." Until now every PR waited for her to merge it, and each task needed its own session.

## Options
1. Keep things as they are: Ari merges every PR and starts every task.
2. Claude writes the Task issues, builds them one after another, and merges into `staging-render` when CI passes. Ari looks only at a few checkpoints.

## Decision
Option 2.

- **Merging:** Claude merges its own PRs into `staging-render` (squash merge) once `backend`, `frontend` and `e2e` all pass. Ari: "yes". `main` stays Ari's.
- **Task issues:** Claude writes them from the Build list and starts on them without asking. Ari: "yes".
- **Design checkpoints:** Ari looks at screenshots at three points only: the test piece (done), the finished kitchen home, and the first open view. Everything else follows `docs/design/REFERENCE.md`. Ari: "yes".
- **Session size:** several tasks in a row in one session, stopping at the checkpoints. Ari: "the usage should be used smartly, but not at the expensive of solid building. so yes".
- **Dependabot:** Claude merges the small updates when CI passes. The big upgrades on #132 stay parked. Ari: "yes".
- **Saving:** keep the Save button as it is today, and keep unsaved typing on the device until a save goes through. Ari: "yes".
- **Notebook:** build it as drawn in Plate XI; the layered trials view stays on the Later list. Ari: "yes".
- **"Trial" journal:** clickable; it opens the notebook. Ari: "'trial' journal needs to be clickable", then "the trial journal is the notebook. so they should open the notebook app." Same as her 2026-12-04 answer.
- **Where login lands:** wide screens go to the kitchen. On a phone, developers go to the kitchen and cooks go to the recipe box. Ari: "yes".
- **Finished means:** the Build list plus the accessibility pass, and Saved cookbooks. Phase 5, draft issues #66–#69 and the Later list are not part of it.
- **Saved cookbooks:** the cook sees who published it (Ari: "yes"); the author is told by a count on their own cookbook, for example "Saved by 3 cooks" (Ari: "yes", then "Count on the cookbook"); no notifications feature; no cap on saves (Ari: "no").
- **Email:** password reset emails are written to the server log for now, no email service. Ari: "mock". A real service (Resend or Brevo, both free to start) comes when real users arrive.
- **Claude's picks, confirmed:** Ari: "go with Claude's picks" (2026-12-19). These were marked "Claude's pick" in the Task issues and are now decided:
  - Sample data (#209): a per-user `show_samples` flag. Sign-up sets it (on by default); "Remove sample data" turns it off. Samples are hidden for that cook, not copied or deleted.
  - Sessions (#211): a session lasts 2 weeks; changing the password signs out the cook's other sessions; a reset link expires after 1 hour and works once (Django's default token).

## Consequences
- The rule "Ari merges every PR" (CLAUDE.md, memory) no longer applies to `staging-render`.
- A bug can reach staging without a human reading the PR, so each Task issue needs tests written first, and CI must pass before a merge.
- Questions that change how something looks still go to Ari; Claude doesn't guess them.

## Revisit when
Something broken reaches staging, or Ari wants to read PRs again.
