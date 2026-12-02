// Toast with every part on a page, in each state a user meets it in: an empty viewport, a toast of
// each priority with title, description, action and close, several stacked, and an anchored toast.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ToastPage from "./fixtures/toast-page.svelte";

describe("Toast axe", () => {
	it("has no violations with no toast", async () => {
		await render(ToastPage);
		await expect.element(page.getByRole("button", { name: "Save" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it.each([
		["low", {}],
		["high", { priority: "high" as const }],
	])("has no violations with a %s priority toast", async (_name, props) => {
		await render(ToastPage, props);
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await expect.element(page.getByText("Your changes were saved.").first()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with toasts stacked", async () => {
		await render(ToastPage);
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await expect.element(page.getByText("Your changes were saved.").nth(1)).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations with an anchored toast", async () => {
		await render(ToastPage);
		await userEvent.click(page.getByRole("button", { name: "Copy link" }));
		await expect.element(page.getByText("Copied")).toBeVisible();
		await expectNoAxeViolations();
	});
});
