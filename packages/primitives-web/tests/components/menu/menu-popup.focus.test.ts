// Menu.Popup focus: Shift+Tab, hover and assistive-technology opens, Tab out of modal filterable
// popups, Escape; where focus goes when an item hides the trigger; Tab during the exit animation.

import type {} from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuFilterScopingFocus from "./fixtures/menu-filter-scoping-focus.svelte";
import MenuFilterScopingIndependent from "./fixtures/menu-filter-scoping-independent.svelte";
import MenuHiddenTriggerRename from "./fixtures/menu-hidden-trigger-rename.svelte";
import MenuInDialogStep from "./fixtures/menu-in-dialog-step.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: false },
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("independent menu focus inside a filterable menu", () => {
	it("returns to its own trigger on Shift+Tab", async () => {
		await render(MenuFilterScopingIndependent);
		page.getByRole("menuitem", { name: "Independent action" }).element().focus();
		await settle();
		await userEvent.keyboard("{Shift>}[Tab]{/Shift}");
		await vi.waitFor(() =>
			expect(page.getByRole("menuitem", { name: "Independent action" }).query()).toBe(null),
		);
		await vi.waitFor(() =>
			expect(page.getByRole("button", { name: "Independent" }).element()).toHaveFocus(),
		);
	});

	describe("focus navigation", () => {
		// A real Tab keypress in the browser exercises the focus guards the way a user does.
		async function pressTab(shift: boolean) {
			await userEvent.keyboard(shift ? "{Shift>}[Tab]{/Shift}" : "[Tab]");
			await settle();
		}

		// Modal focus management hides everything outside the popup from assistive technology, the
		// same way `Dialog` does, with no modal attribute on the popup itself.
		function isHiddenFromAssistiveTechnology(element: Element) {
			return element.closest('[aria-hidden="true"], [inert]') !== null;
		}

		it("does not trap a hover-opened popup", async () => {
			await render(MenuFilterScopingFocus, {
				variant: "open-method",
				openOnHover: true,
			});

			await userEvent.hover(page.getByRole("button", { name: "Actions" }).element());
			await vi.waitFor(() => page.getByTestId("popup").element());

			expect(isHiddenFromAssistiveTechnology(page.getByTestId("after").element())).toBe(false);
		});

		it("does not trap a popup opened by an assistive technology click", async () => {
			await render(MenuFilterScopingFocus, { variant: "open-method" });

			// An assistive technology activation reports no pointer type.
			const trigger = page.getByRole("button", { name: "Actions" }).element();
			dispatch(trigger, "pointerdown", { pointerType: "" });
			dispatch(trigger, "mousedown");
			dispatch(trigger, "click", { detail: 1 });
			await vi.waitFor(() => page.getByTestId("popup").element());

			expect(isHiddenFromAssistiveTechnology(page.getByTestId("after").element())).toBe(false);
		});

		it("lets Tab leave a modal filterable popup and closes it", async () => {
			await render(MenuFilterScopingFocus);
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			expect(isHiddenFromAssistiveTechnology(page.getByTestId("after").element())).toBe(false);

			await pressTab(false);
			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
		});

		it("skips Clear when tabbing out of the popup", async () => {
			await render(MenuFilterScopingFocus, { variant: "clear" });
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(page.getByLabelText("Clear query", { exact: true }).element()).toHaveAttribute(
				"tabindex",
				"-1",
			);

			await pressTab(false);
			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
		});

		it("closes the popup with Escape and returns focus to the trigger", async () => {
			await render(MenuFilterScopingFocus);
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			});

			await userEvent.keyboard("[Escape]");

			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("button", { name: "Actions" }).element()).toHaveFocus();
			});
		});

		it("lets Tab leave the popup with modal={false}", async () => {
			await render(MenuFilterScopingFocus, { modal: false });
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			expect(isHiddenFromAssistiveTechnology(page.getByTestId("after").element())).toBe(false);

			await userEvent.tab();
			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
		});

		it("does not trap a menu opened by touch", async () => {
			await render(MenuFilterScopingFocus, { variant: "touch" });

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			dispatch(trigger, "pointerdown", { pointerType: "touch" });
			dispatch(trigger, "mousedown");

			await vi.waitFor(() => page.getByTestId("popup").element());
			expect(isHiddenFromAssistiveTechnology(page.getByTestId("after").element())).toBe(false);
		});

		it("leaves a filterable submenu accessible inside its parent", async () => {
			await render(MenuFilterScopingFocus, { submenu: true });
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");

			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter more" }).element(),
			);
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			// The submenu runs no modal focus management of its own.
			expect(isHiddenFromAssistiveTechnology(page.getByTestId("submenu-popup").element())).toBe(
				false,
			);
		});
	});
});

describe("Menu.Popup focus when the trigger hides", () => {
	it("keeps focus on an input that autofocuses when the trigger is hidden as the menu closes", async () => {
		await render(MenuHiddenTriggerRename);
		// Leaves the other trigger in the return-focus history.
		await userEvent.click(page.getByRole("button", { name: "Other" }));
		await expect.element(page.getByRole("menuitem", { name: "Item" })).toBeInTheDocument();
		await userEvent.keyboard("[Escape]");
		await expect.element(page.getByRole("menuitem", { name: "Item" })).not.toBeInTheDocument();

		await userEvent.click(page.getByRole("button", { name: "Actions" }));
		await userEvent.click(page.getByRole("menuitem", { name: "Rename" }));

		const input = page.getByRole("textbox", { name: "Name" });
		await expect.element(input).toBeInTheDocument();
		await expect.element(page.getByRole("menuitem", { name: "Rename" })).not.toBeInTheDocument();
		await settle();
		expect(input.element()).toHaveFocus();
	});

	it.each([
		{ name: "its trigger", live: false },
		// Live regions outside a modal stay exposed to assistive tech.
		{ name: "its trigger in a live region", live: true },
	])(
		"does not move focus behind a modal dialog to $name when an item hides the menu trigger",
		async ({ live }) => {
			await render(MenuInDialogStep, { live });
			// Held, as the original's query is: the open modal dialog hides it from role queries.
			const dialogTrigger = page.getByRole("button", { name: "Create" }).element();
			await userEvent.click(dialogTrigger);
			await userEvent.click(page.getByRole("button", { name: "Template" }));
			await userEvent.click(page.getByRole("menuitem", { name: "Blank" }));

			await expect.element(page.getByRole("menuitem", { name: "Blank" })).not.toBeInTheDocument();
			await settle();
			expect(page.getByRole("dialog").element()).toBeInTheDocument();
			expect(dialogTrigger).not.toHaveFocus();
		},
	);
});

describe("Menu.Popup focus guards during its exit animation", () => {
	beforeEach(() => {
		// The guards outlive `open` by a microtask only while exit animations run.
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	});

	it("moves focus after the trigger when Tab leaves the popup during its exit animation", async () => {
		injectStyle(`
			.popup[data-ending-style] { animation: fade-out 200ms forwards; }
			@keyframes fade-out { to { opacity: 0; } }
		`);
		await render(MenuDemo, {
			rootProps: { modal: false },
			triggerText: "Toggle",
			popupProps: { class: "popup" },
			items: [{ label: "Inside" }],
			itemProps: { "data-testid": "inside" },
		});

		await userEvent.click(page.getByRole("button", { name: "Toggle" }));
		// Menu moves focus to the popup itself.
		await expect.element(page.getByTestId("popup")).toHaveFocus();
		const inside = page.getByTestId("inside").element() as HTMLElement;
		inside.focus();
		await settle();
		await userEvent.keyboard("{Escape}");

		expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
		// The closing popup is inert and focus is back on the trigger (Q39), where the original
		// keeps it on the item until the exit ends. Tab still leaves for the element after the trigger.
		expect(page.getByRole("button", { name: "Toggle" }).element()).toHaveFocus();

		await userEvent.tab();

		const after = page.getByRole("button", { name: "Outside" });
		expect(after.element()).toHaveFocus();
		await expect.element(page.getByTestId("popup")).not.toBeInTheDocument();
		expect(after.element()).toHaveFocus();
	});
});
