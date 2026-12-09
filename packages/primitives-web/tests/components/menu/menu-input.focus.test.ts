// Menu.Input focus: leaves focus on another control in the popup when the pointer moves; returns
// focus to the parent input when the pointer moves back over the parent popup; returns focus to the
// parent input when a mouse enters the trigger after a tap; restores the parent input highlight…

import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuFilterRootAMenu from "./fixtures/menu-filter-root-a-menu.svelte";
import MenuFilterRootANestedFilter from "./fixtures/menu-filter-root-a-nested-filter.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";
import MenuFilterRootCNested from "./fixtures/menu-filter-root-c-nested.svelte";
import MenuFilterRootCPlainSubmenu from "./fixtures/menu-filter-root-c-plain-submenu.svelte";
import MenuFilterRootCSiblingSubmenus from "./fixtures/menu-filter-root-c-sibling-submenus.svelte";

// The engine the components see: WebKit only where a test turns it on.
const engine = vi.hoisted(() => ({ webkit: false }));

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: {
				...actual.userAgent.engine,
				get webkit() {
					return engine.webkit;
				},
			},
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

/** Turns animations on for this test only. */
function enableAnimations() {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	onTestFinished(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});
}

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("focus ownership inside the popup", () => {
		it("leaves focus on another control in the popup when the pointer moves", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				popupProps: { "data-testid": "popup" } as Record<string, unknown>,
				auxiliary: true,
				items: ["Rename"],
			});

			const auxiliary = page.getByRole("button", { name: "Auxiliary action" }).element();
			auxiliary.focus();
			await settle();

			dispatch(page.getByTestId("popup").element(), "mousemove");

			expect(auxiliary).toHaveFocus();
		});

		it("returns focus to the parent input when the pointer moves back over the parent popup", async () => {
			await render(MenuFilterRootCNested, {
				submenuTriggerProps: { delay: 0, closeDelay: 1000 },
			});

			const rootInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			// Let the root popup's initial focus land first so it can't steal focus from the click below.
			await nextFrame();
			await settle();
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveAttribute("data-highlighted");
			});
			await userEvent.click(submenuInput);
			expect(submenuInput).toHaveFocus();

			// Back over the still-open submenu's trigger.
			dispatch(submenuTrigger, "mousemove");

			expect(rootInput).toHaveFocus();
			await vi.waitFor(() => {
				expect(rootInput).toHaveAttribute("data-highlighted");
			});
			expect(submenuInput).not.toHaveAttribute("data-highlighted");
			expect(submenuInput).toBeVisible();
		});

		it("returns focus to the parent input when a mouse enters the trigger after a tap", async () => {
			await render(MenuFilterRootCNested, {
				submenuTriggerProps: { delay: 0, closeDelay: 1000 },
			});

			const rootInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			// The root popup's initial focus runs a frame after mounting. Let it land so it can't
			// steal focus from the tap below.
			await nextFrame();
			await settle();

			dispatch(submenuInput, "pointerdown", { pointerType: "touch" });
			submenuInput.focus();
			await settle();
			expect(submenuInput).toHaveFocus();

			// A mouse entering fires `pointerover` and `mouseover` before any `pointermove`.
			dispatch(submenuTrigger, "pointerover", { pointerType: "mouse" });
			dispatch(submenuTrigger, "mouseover");

			expect(rootInput).toHaveFocus();
		});

		it("restores the parent input highlight when the pointer returns from a plain submenu", async () => {
			await render(MenuFilterRootCPlainSubmenu, { list: true });

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			const trigger = page.getByRole("menuitem", { name: "Share" }).element();
			await userEvent.hover(trigger);
			const item = await vi.waitFor(() => page.getByRole("menuitem", { name: "Email" }).element());
			dispatch(item, "mousemove");
			expect(item).toHaveFocus();
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("data-highlighted");
			});

			dispatch(trigger, "mouseover");
			expect(input).toHaveFocus();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("data-highlighted");
			});
		});

		it("returns focus to the parent input once a pointer-opened submenu unmounts", async () => {
			await render(MenuFilterRootCNested, {
				rootItems: ["Rename"],
				submenuTriggerProps: { delay: 0, closeDelay: 0 },
			});

			await userEvent.hover(page.getByRole("menuitem", { name: "Move to folder" }).element());
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			await userEvent.hover(page.getByRole("menuitem", { name: "Rename" }).element());
			await vi.waitFor(() => {
				expect(submenuInput).not.toBeInTheDocument();
			});

			const rootInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(rootInput).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(rootInput).toHaveAttribute("data-highlighted");
			});
		});

		it("opens a hovered submenu without moving focus until the pointer enters it", async () => {
			await render(MenuFilterRootCNested, {
				submenuPopupProps: { "data-testid": "submenu-popup" } as Record<string, unknown>,
			});

			const rootInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(rootInput).toHaveFocus();
			});

			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await nextFrame();
			await settle();
			expect(rootInput).toHaveFocus();
			expect(rootInput).toHaveAttribute("data-highlighted");

			dispatch(page.getByTestId("submenu-popup").element(), "mousemove");
			expect(submenuInput).toHaveFocus();
			await vi.waitFor(() => {
				expect(submenuInput).toHaveAttribute("data-highlighted");
			});
		});

		it("moves focus back to the parent input while the pointer moves between submenu triggers", async () => {
			await render(MenuFilterRootCSiblingSubmenus, {
				onRootInputFocus: () => {},
			});
			const rootInput = page.getByRole("searchbox", { name: "Filter actions" }).element();

			await userEvent.hover(page.getByRole("menuitem", { name: "Move to folder" }).element());
			const firstInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter Move to folder" }).element(),
			);
			dispatch(firstInput, "mousemove");
			await vi.waitFor(() => {
				expect(firstInput).toHaveFocus();
			});

			await userEvent.hover(page.getByRole("menuitem", { name: "Share" }).element());
			await vi.waitFor(() => {
				expect(rootInput).toHaveFocus();
			});
			const secondInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter Share" }).element(),
			);
			// Let the second submenu's open settle without moving focus.
			await nextFrame();
			await settle();
			expect(rootInput).toHaveFocus();

			dispatch(secondInput, "mousemove");
			expect(secondInput).toHaveFocus();
		});
	});

	describe("leaving the menu", () => {
		it("closes on Escape even with a query typed", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				items: ["Rename"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			(input as HTMLInputElement).value = "ren";
			dispatch(input, "input");
			expect(input).toHaveValue("ren");
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("[Escape]");

			// Escape closes outright; it does not clear the query first.
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("button", { name: "Actions" }).element()).toHaveFocus();
			});
		});

		it("closes and returns focus to the trigger on Shift+Tab from the input", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				items: ["Rename"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("{Shift>}[Tab]{/Shift}");
			await settle();

			// Backward tabbing mirrors a plain menu: the popup closes and the trigger regains focus.
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("button", { name: "Actions" }).element()).toHaveFocus();
			});
		});

		it("keeps input focus when a Shift+Tab close is canceled", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: {
					defaultOpen: true,
					onOpenChange(open, details) {
						if (!open) {
							details.cancel();
						}
					},
				},
				items: ["Rename"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("{Shift>}[Tab]{/Shift}");
			await settle();

			expect(input).toHaveFocus();
			expect(page.getByRole("button", { name: "Actions" }).element()).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			await userEvent.type(input, "r");
			expect(input).toHaveValue("r");
		});
	});

	describe("filtering", () => {
		it("keeps the input highlighted on a pointer open after keyboard interaction", async () => {
			await render(MenuDemo, {
				providerProps: { autoHighlight: "always" },
				inputProps: { "aria-label": "Filter actions" },
				listProps: {},
				items: [{ label: "Rename" }, { label: "Delete" }],
				triggerText: "Actions",
			});
			const trigger = page.getByRole("button", { name: "Actions" });
			const input = page.getByRole("searchbox", { name: "Filter actions" });
			const rename = page.getByRole("menuitem", { name: "Rename" });

			await userEvent.click(trigger);
			await expect.element(input).toHaveFocus();
			await vi.waitFor(() => {
				expect(input.element()).toHaveAttribute("aria-activedescendant", rename.element().id);
			});
			expect(input.element()).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("[ArrowDown]");
			expect(input.element()).not.toHaveAttribute("data-highlighted");

			await userEvent.keyboard("[Escape]");
			await expect.element(page.getByTestId("popup")).not.toBeInTheDocument();

			await userEvent.click(trigger);
			await expect.element(input).toHaveFocus();
			await vi.waitFor(() => {
				expect(input.element()).toHaveAttribute("aria-activedescendant", rename.element().id);
			});
			expect(input.element()).toHaveAttribute("data-highlighted");
		});

		it("moves focus past the menu when tabbing from the input", async () => {
			await render(MenuFilterRootAMenu, {
				rootProps: { defaultOpen: true, modal: false },
				listProps: { style: "height: 1px; overflow: auto" },
				items: [
					{ text: "Rename", props: { style: "height: 10px" } },
					{ text: "Duplicate", props: { style: "height: 10px" } },
				],
				after: true,
			});

			const input = page
				.getByRole("searchbox", {
					name: "Filter actions",
				})
				.element() as HTMLInputElement;
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("[Tab]");
			await settle();

			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
		});

		it("closes a filterable submenu and moves focus to the next element when tabbing forward", async () => {
			await render(MenuFilterRootANestedFilter, {
				rootProps: { defaultOpen: true, modal: false },
				inputs: true,
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowRight]");

			const submenuInput = await vi.waitFor(() =>
				page
					.getByRole("searchbox", {
						name: "Filter sharing options",
					})
					.element(),
			);
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			await userEvent.tab();

			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null);
			});
		});

		it("closes a pointer-opened filterable submenu and moves focus forward when tabbing", async () => {
			// Exit transitions keep the closing popups mounted while focus relocates.
			enableAnimations();
			injectStyle(`
        .filter-popup { transition: opacity 50ms; opacity: 1; }
        .filter-popup[data-ending-style] { opacity: 0; }
      `);

			await render(MenuFilterRootANestedFilter, {
				rootProps: { modal: false },
				submenuTriggerProps: { openOnHover: false },
				popupClass: "filter-popup",
				inputs: true,
			});

			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());

			const submenuTrigger = await vi.waitFor(() =>
				page.getByRole("menuitem", { name: "Share" }).element(),
			);
			await userEvent.click(submenuTrigger);

			const submenuInput = await vi.waitFor(() =>
				page
					.getByRole("searchbox", {
						name: "Filter sharing options",
					})
					.element(),
			);
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			await userEvent.tab();

			await vi.waitFor(() => {
				expect(page.getByTestId("after").element()).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null);
			});
		});
	});
});

describe("Menu.Input with WebKit's focus handling", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("passes focus through the popup when an arrow key returns to the input", async () => {
		engine.webkit = true;
		onTestFinished(() => {
			engine.webkit = false;
		});
		await render(MenuDemo, {
			open: true,
			providerProps: {},
			listProps: {},
			items: [{ label: "Apple" }, { label: "Banana" }],
			triggerText: "Actions",
		});
		const input = page.getByRole("searchbox", { name: "Filter" });
		await expect.element(input).toHaveFocus();
		await userEvent.keyboard("[ArrowDown]");
		await expect.element(input).toHaveAttribute("aria-activedescendant");

		const popup = page.getByRole("dialog").element();
		const focused: Element[] = [];
		popup.addEventListener("focusin", (event) => focused.push(event.target as Element));

		// Safari VoiceOver doesn't follow a removed `aria-activedescendant` back to the input.
		await userEvent.keyboard("[ArrowUp]");

		expect(input.element()).not.toHaveAttribute("aria-activedescendant");
		expect(focused).toEqual([popup, input.element()]);
		expect(input.element()).toHaveFocus();
	});
});
