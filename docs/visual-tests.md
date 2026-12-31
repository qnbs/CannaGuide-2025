# Visual tests

`apps/web/tests/visual` compares the main views with checked reference pictures, in every pull
request that changes the app. A difference fails the job `E2E Tests (visual)`, and with it the
required check `CI Status`.

- Desktop (1280 x 800): five views in all nine color themes, four more in the standard theme.
- Phone (390 x 844): all nine views in the standard theme.
- The built app runs with its real Content Security Policy, a fixed date and a fixed random
  sequence. The theme is chosen in the settings and has to survive a restart. Every view has to
  show its own content before the picture is taken.
- There is no retry, and a missing reference fails.

`cases.ts` lists the views, themes and sizes. `scripts/security/visual-references.test.mjs` fails
when a reference is missing, left over, of the wrong size, or the same as another one.

## When a view changes on purpose

1. Push the change. The job fails and uploads the artifact `e2e-traces-shard2-<run>`.
2. Look at every picture in it: `*-expected.png`, `*-actual.png` and `*-diff.png`, or
   `new-<theme>-<view>.png` for a view without a reference. Check that it shows the right view, theme
   and data, and no dialog, error or loading state.
3. Copy the checked pictures to `references/<project>/<theme>-<view>.png` and commit them with the
   change. Say in the pull request what changed.

Pictures come only from CI. Another machine has other fonts and graphics, so its pictures differ.
Do not raise `maxDiffPixels`, add a retry or hide a part of the page to calm a test: find out what
moves. A new reference is a statement that somebody looked at it.

The older `tests/e2e/visual-regression.e2e.ts` and its 45 pictures do not run. Most of them do not
show their theme (GH #1099).
