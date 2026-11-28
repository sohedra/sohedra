// The accessibility tree of Switch on a page, in each state a user meets it in, and the axe checks
// for each state, beside labels, in an invalid Field and as a native button.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import SwitchAxe from "./fixtures/switch-axe.svelte";
import SwitchPage from "./fixtures/switch-page.svelte";

describe("Switch accessibility tree", () => {
	it("shows unchecked switches, each named by its label", async () => {
		const screen = await render(SwitchPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: first
			- switch "first"
			- text: second
			- switch "second"
			- text: third
			- switch "third"
			- switch "Notifications"
			- text: Notifications
		`);
	});

	it("shows the checked state", async () => {
		const screen = await render(SwitchPage, { defaultChecked: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: first
			- switch "first" [checked]
			- text: second
			- switch "second" [checked]
			- text: third
			- switch "third" [checked]
			- switch "Notifications" [checked]
			- text: Notifications
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(SwitchPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: first
			- switch "first" [disabled]
			- text: second
			- switch "second" [disabled]
			- text: third
			- switch "third" [disabled]
			- switch "Notifications" [disabled]
			- text: Notifications
		`);
	});

	it("shows read-only switches as the unchecked ones", async () => {
		const screen = await render(SwitchPage, { readOnly: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: first
			- switch "first"
			- text: second
			- switch "second"
			- text: third
			- switch "third"
			- switch "Notifications"
			- text: Notifications
		`);
	});

	it("shows required switches as the unchecked ones", async () => {
		const screen = await render(SwitchPage, { required: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: first
			- switch "first"
			- text: second
			- switch "second"
			- text: third
			- switch "third"
			- switch "Notifications"
			- text: Notifications
		`);
	});
});

describe("Switch axe", () => {
	it.each([
		["off", {}],
		["on", { checked: true }],
		["disabled", { disabled: true }],
		["read-only", { readOnly: true }],
		["required", { required: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(SwitchAxe, props);
		await expect.element(screen.getByRole("switch", { name: "Notifications" })).toBeInTheDocument();
		await expect.element(screen.getByRole("switch", { name: "Auto-save" })).toBeInTheDocument();
		await expect.element(screen.getByRole("switch", { name: "Sync" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
