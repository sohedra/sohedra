// The accessibility tree of Switch on a page and in Fields, in each state a user meets it in, and
// the axe checks for each state, beside labels, in an invalid Field and as a native button.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import SwitchInFields from "./fixtures/switch-in-fields.svelte";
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

describe("Switch accessibility tree in Fields", () => {
	it("shows the switches in Fields named by their labels", async () => {
		const screen = await render(SwitchInFields);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- switch "Notifications"
			- text: Notifications
			- switch "Dark mode"
			- text: Dark mode Required.
			- switch "Auto-save"
			- text: Auto-save Sync
			- switch "Sync"
		`);
	});

	it("shows the checked state in Fields", async () => {
		const screen = await render(SwitchInFields, { checked: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- switch "Notifications" [checked]
			- text: Notifications
			- switch "Dark mode" [checked]
			- text: Dark mode Required.
			- switch "Auto-save" [checked]
			- text: Auto-save Sync
			- switch "Sync" [checked]
		`);
	});

	it("shows the disabled state in Fields", async () => {
		const screen = await render(SwitchInFields, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- switch "Notifications" [disabled]
			- text: Notifications
			- switch "Dark mode" [disabled]
			- text: Dark mode Required.
			- switch "Auto-save" [disabled]
			- text: Auto-save Sync
			- switch "Sync" [disabled]
		`);
	});

	it("shows read-only switches in Fields as the unchecked ones", async () => {
		const screen = await render(SwitchInFields, { readOnly: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- switch "Notifications"
			- text: Notifications
			- switch "Dark mode"
			- text: Dark mode Required.
			- switch "Auto-save"
			- text: Auto-save Sync
			- switch "Sync"
		`);
	});

	it("shows required switches in Fields as the unchecked ones", async () => {
		const screen = await render(SwitchInFields, { required: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- switch "Notifications"
			- text: Notifications
			- switch "Dark mode"
			- text: Dark mode Required.
			- switch "Auto-save"
			- text: Auto-save Sync
			- switch "Sync"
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
		const screen = await render(SwitchInFields, props);
		await expect.element(screen.getByRole("switch", { name: "Notifications" })).toBeInTheDocument();
		await expect.element(screen.getByRole("switch", { name: "Auto-save" })).toBeInTheDocument();
		await expect.element(screen.getByRole("switch", { name: "Sync" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
