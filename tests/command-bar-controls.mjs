import assert from "node:assert/strict";
import { assertControlReachable } from "./artifact-controls.mjs";

const expectedActions = ["Open command palette", "Inbox", "Create new"];

/**
 * Check the complete action inventory, not just a count that permits substitutions.
 * Breadcrumb switchers live inside the banner's navigation and are not actions.
 */
export async function assertCommandBarActions(page) {
  const header = page.getByRole("banner");
  const names = await header
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons
        .filter((button) => !button.closest?.("nav"))
        .map((button) => button.getAttribute("aria-label")),
    );
  const themeAction = names.find((name) =>
    /^Switch to (light|dark) theme$/.test(name),
  );
  const accountAction = names.find((name) => /^Account: .+$/.test(name));
  assert.deepEqual(
    [...names].sort(),
    [...expectedActions, themeAction, accountAction].sort(),
    "Every command-bar action must be present exactly once",
  );
  for (const name of names) {
    // This checks visible bounds, nine pointer targets, enabled state, and
    // Playwright click actionability without navigating away or changing theme.
    await assertControlReachable(
      header.getByRole("button", { name, exact: true }),
    );
  }
}
