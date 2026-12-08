# Team Working Agreement & Definition of Done (DoD)

## Working Agreement
- One task = one branch = one Pull Request (named after the Task ID, e.g., `S1-SM-03`).
- Avoid direct commits to `main`; use Pull Requests for review and tracking.
- Update the Google Sheet (`Status = Merged` and `PR link`) once a PR is merged.

## Definition of Done (DoD)
- Task deliverable is complete and matches the Sprint Task Plan.
- File is placed in its proper directory and free of sensitive credentials (`.env`, passwords).
- Reviewed, merged into `main`, and logged in the tracker.

## Role Guide (30 PRs per Sprint)
- **Developer (8 PRs):** App features, UI, forms, API/backend logic, and permission checks.
- **DB Admin (6 PRs):** Schema migrations, constraints, seed data, views, and queries.
- **Tester (6 PRs):** Test plans, test cases, permission matrix checks, smoke tests, and bug reports.
- **UI/UX Designer (5 PRs):** Design system, wireframes, mockups, handoff notes, and usability reviews.
- **Scrum Master (5 PRs):** Repo setup, sprint boards, working agreements, impediment logs, and retrospectives.
