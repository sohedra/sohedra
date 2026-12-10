// Menubar focus: leave their tab stop to a composite around them; keep their own tab stop outside a
// composite; open a menu on the Space keydown inside a composite; make a Menu.Trigger in a menubar
// one of its items, without focus guards; focuses a menubar item without immediately opening the…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenubarCompositeTriggers from "./fixtures/menubar-composite-triggers.svelte";
import MenubarDemo from "./fixtures/menubar-demo.svelte";
import MenubarMenus, { type MenuSpec } from "./fixtures/menubar-menus.svelte";
import MenubarTriggerless from "./fixtures/menubar-triggerless.svelte";

const fileMenu = (overrides: Partial<MenuSpec> = {}): MenuSpec => ({
	label: "File",
	triggerTestId: "file-trigger",
	menuTestId: "file-menu",
	items: [{ label: "Open" }],
	...overrides,
});

const TRIGGERS = ["menu-trigger", "popover-trigger", "dialog-trigger"];

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

async function wait(ms: number) {
	await new Promise((resolve) => setTimeout(resolve, ms));
	await settle();
}

describe("composite-aware triggers", () => {
	it("leave their tab stop to a composite around them", async () => {
		await render(MenubarCompositeTriggers, { inToolbar: true });
		for (const testId of TRIGGERS) {
			expect(page.getByTestId(testId).element()).not.toHaveAttribute("tabindex");
		}
	});

	it("keep their own tab stop outside a composite", async () => {
		await render(MenubarCompositeTriggers, { inToolbar: false });
		for (const testId of TRIGGERS) {
			expect(page.getByTestId(testId).element()).toHaveAttribute("tabindex", "0");
		}
	});

	it("open a menu on the Space keydown inside a composite", async () => {
		await render(MenubarCompositeTriggers, { inToolbar: true });
		const trigger = page.getByTestId("menu-trigger").element();
		trigger.focus();

		dispatch(trigger, "keydown", { key: " " });

		await vi.waitFor(() => {
			expect(page.getByTestId("menu").query()).not.toBe(null);
		});
	});

	it("make a Menu.Trigger in a menubar one of its items, without focus guards", async () => {
		await render(MenubarMenus, {
			menus: [
				{
					label: "File",
					triggerTestId: "file-trigger",
					items: [{ label: "Open" }],
				},
				{
					label: "Edit",
					triggerTestId: "edit-trigger",
					items: [{ label: "Copy" }],
				},
			],
		});
		const file = page.getByTestId("file-trigger").element();
		const edit = page.getByTestId("edit-trigger").element();

		expect(file).toHaveAttribute("role", "menuitem");
		expect(file).toHaveAttribute("tabindex", "0");
		expect(edit).toHaveAttribute("tabindex", "-1");

		await userEvent.click(file);
		await vi.waitFor(() => page.getByRole("menu").element());
		// A standalone trigger renders a focus guard (no `data-type`) on each side while it owns the
		// open menu; the portal's own guards are `data-type="outside"`.
		const isTriggerGuard = (element: Element | null) =>
			element?.hasAttribute("data-sohedra-focus-guard") === true &&
			!element.hasAttribute("data-type");
		expect(isTriggerGuard(file.previousElementSibling)).toBe(false);
		expect(isTriggerGuard(file.nextElementSibling)).toBe(false);
	});
});

describe("Menubar", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" },
		{ name: "detached triggers", variant: "detached" },
		{ name: "multiple contained triggers", variant: "multiple" },
	] as const)("when using $name", ({ variant }) => {
		const renderMenubar = (props: Record<string, unknown> = {}) =>
			render(MenubarDemo, { variant, ...props });

		describe("focus behavior", () => {
			it("focuses a menubar item without immediately opening the menu", async () => {
				await renderMenubar();

				await userEvent.tab();

				const fileTrigger = page.getByTestId("file-trigger").element();
				await vi.waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});
				expect(page.getByTestId("file-menu").query()).toBe(null);

				await wait(50);

				await userEvent.keyboard("{Enter}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});
			});
		});
	});

	it("keeps focus on an outside target when a triggerless menubar menu closes", async () => {
		await render(MenubarTriggerless);
		const outside = page.getByTestId("outside").element();

		// A scripted press, as the original's: the modal menu's internal backdrop covers the button
		// from a real pointer.
		scriptedClick(outside);

		await vi.waitFor(() => {
			expect(page.getByTestId("triggerless-menu").element()).not.toHaveAttribute("data-open");
		});
		expect(outside).toHaveFocus();
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" },
		{ name: "detached triggers", variant: "detached" },
		{ name: "multiple contained triggers", variant: "multiple" },
	] as const)("when using $name", ({ variant }) => {
		const renderMenubar = (props: Record<string, unknown> = {}) =>
			render(MenubarDemo, { variant, ...props });

		describe("prop: disabled", () => {
			it("disables child menus when menubar is disabled", async () => {
				await renderMenubar({ disabled: true });

				const fileTrigger = page.getByTestId("file-trigger").element();

				expect(fileTrigger).toHaveAttribute("disabled");

				// It should not be reachable via Tab
				await userEvent.tab();
				expect(fileTrigger).not.toHaveFocus();
				expect(document.body).toHaveFocus();

				// Clicking should not open the menu. Playwright waits for a disabled element to be
				// enabled: the click is forced.
				await userEvent.click(fileTrigger, { force: true });
				expect(page.getByTestId("file-menu").query()).toBe(null);
			});
		});
	});

	describe("disabled state", () => {
		it("keeps the menubar reachable when the first trigger is disabled", async () => {
			await render(MenubarMenus, {
				menubar: { style: "display: flex" },
				menus: [
					fileMenu({ triggerDisabled: true }),
					{
						label: "Edit",
						triggerTestId: "edit-trigger",
						items: [{ label: "Copy" }],
					},
				],
			});

			const fileTrigger = page.getByTestId("file-trigger").element();
			const editTrigger = page.getByTestId("edit-trigger").element();

			expect(fileTrigger).toHaveAttribute("disabled");
			expect(fileTrigger).toHaveAttribute("tabindex", "-1");
			expect(editTrigger).toHaveAttribute("tabindex", "0");

			// The disabled first trigger must not swallow the only tab stop.
			await userEvent.tab();
			expect(editTrigger).toHaveFocus();
		});
	});
});
