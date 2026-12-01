// Dialog.Portal in Svelte's async mode (the sync run leaves this file out): a `<svelte:boundary>`
// outside the Portal and an `await` in the popup of a dialog open from the start show the
// boundary's pending snippet, then open the dialog once the content arrives, with no update loop.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import DialogPortalSuspense from "./fixtures/dialog-portal-suspense.svelte";

describe("Dialog.Portal", () => {
	describe("with a boundary outside it and an await in the popup", () => {
		it("shows the boundary's pending snippet until the content arrives", async () => {
			const content = Promise.withResolvers<string>();
			await render(DialogPortalSuspense, { promise: content.promise });

			await expect.element(page.getByText("Loading…")).toBeVisible();
			expect(page.getByRole("dialog").query()).toBe(null);

			content.resolve("Greetings");

			await expect.element(page.getByText("Greetings")).toBeVisible();
			expect(page.getByText("Loading…").query()).toBe(null);
		});

		it("opens the dialog with its content once the content arrives, without an error", async () => {
			const errors = vi.spyOn(console, "error");
			const content = Promise.withResolvers<string>();
			await render(DialogPortalSuspense, { promise: content.promise });

			content.resolve("Greetings");

			await expect.element(page.getByRole("dialog")).toHaveAttribute("data-open");
			await expect.element(page.getByText("Greetings")).toBeVisible();
			expect(errors).not.toHaveBeenCalled();
		});
	});
});
