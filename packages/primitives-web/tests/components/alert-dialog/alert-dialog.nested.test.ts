// An alert dialog nested in dialogs: it reports itself nested in a dialog that is nested in turn.

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { liftPopups } from "../../kit/kit-style.js";
import AlertDialogNestedInDialogs from "./fixtures/alert-dialog-nested-in-dialogs.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("AlertDialog.Root nesting", () => {
	it("is nested in a dialog that is itself nested", async () => {
		await render(AlertDialogNestedInDialogs);

		await expect.element(page.getByTestId("nested-flag").element()).toHaveTextContent("true");
	});
});
