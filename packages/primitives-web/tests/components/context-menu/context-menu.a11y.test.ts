// ContextMenu on a page, in each state a user meets it in: no axe violations closed, open at the
// pointer, and with a submenu open.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ContextMenuPage from "./fixtures/context-menu-page.svelte";

const area = () => page.getByText("Right-click here");

describe("ContextMenu axe", () => {
	it("has no violations closed", async () => {
		await render(ContextMenuPage);
		await expect.element(area()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open", async () => {
		await render(ContextMenuPage);
		await userEvent.click(area(), { button: "right" });
		await expect.element(page.getByRole("menu")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with a submenu open", async () => {
		await render(ContextMenuPage);
		await userEvent.click(area(), { button: "right" });
		await userEvent.click(page.getByRole("menuitem", { name: "More" }));
		await expect.element(page.getByRole("menuitem", { name: "Inspect" })).toBeVisible();
		await expectNoAxeViolations();
	});
});
