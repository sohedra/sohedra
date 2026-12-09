// Menu.Input: throws when Trigger is rendered without a root or handle; throws when <Menu.> is
// rendered without a filter provider; keeps the matching items mounted; ignores in the input while
// the popup animates out; ignores text typed in the input while the popup animates out with…

import type {} from "@sohedra/primitives-core/foundation/kernel";
// Menu filter parts conformance: excludes Clear from the tab order and accessibility tree; throws
// when Trigger is rendered without a root or handle
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type { MenuFilterProviderChangeEventDetails } from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import MenuFilterRootAFilterableSubmenu from "./fixtures/menu-filter-root-a-filterable-submenu.svelte";
import MenuFilterRootAMenu from "./fixtures/menu-filter-root-a-menu.svelte";
import MenuFilterRootANestedFilter from "./fixtures/menu-filter-root-a-nested-filter.svelte";
import MenuFilterRootATracked from "./fixtures/menu-filter-root-a-tracked.svelte";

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

/** Turns animations on for this test only. */
function enableAnimations() {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	onTestFinished(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});
}

const items = (...texts: string[]) => texts.map((text) => ({ text }));

// WebKit on macOS moves no caret on Home and End (they scroll), so its caret stays put there; WebKit
// elsewhere moves it as the other engines do. In every engine the key's default action isn't
// prevented.
const homeEndMoveCaret = server.browser !== "webkit" || server.platform !== "darwin";

/** Whether the last key press's default action was prevented, read once it reached the window. */
function trackKeyDefaults(): () => boolean {
	let prevented = false;
	const record = (event: KeyboardEvent) => {
		prevented = event.defaultPrevented;
	};
	window.addEventListener("keydown", record);
	onTestFinished(() => window.removeEventListener("keydown", record));
	return () => prevented;
}

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("Menu filter parts conformance", () => {
	it("throws when Trigger is rendered without a root or handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.Trigger as never)).rejects.toThrow(
				"Sohedra: <Menu.Trigger> must be placed within <Menu.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.each([
		["Input", Menu.Input],
		["Clear", Menu.Clear],
		["Empty", Menu.Empty],
	])("throws when <Menu.%s> is rendered without a filter provider", async (part, component) => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(component as never)).rejects.toThrow(
				`Sohedra: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("opening with a query", () => {
		it("keeps the matching items mounted", async () => {
			// An element only comes back from a remount.
			const nodes = { Rename: new Set<Element>(), Copy: new Set<Element>() };

			await render(MenuFilterRootATracked, { nodes });

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			await userEvent.click(trigger);

			const rename = await vi.waitFor(() =>
				page.getByRole("menuitem", { name: "Rename" }).element(),
			);
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Copy" }).query()).toBe(null);
			});
			// A non-matching item renders once so its text can be read; a match is never remounted.
			expect(nodes.Copy.size).toBe(1);
			expect(nodes.Rename.size).toBe(1);
			expect(rename).toContainElement([...nodes.Rename][0] as HTMLElement);
		});
	});

	describe("filtering", () => {
		it.each(["ArrowDown", "ArrowUp"])(
			"ignores %s in the input while the popup animates out",
			async (key) => {
				enableAnimations();
				injectStyle(`
          .filter-menu-exit-test[data-ending-style] {
            animation: filter-menu-exit-test 10s linear;
          }
          @keyframes filter-menu-exit-test {
            from { opacity: 1; }
            to { opacity: 0; }
          }
        `);

				const onOpenChange = vi.fn();
				await render(MenuFilterRootAMenu, {
					rootProps: { onOpenChange },
					popupProps: { class: "filter-menu-exit-test" },
					items: items("Rename"),
				});

				const trigger = page.getByRole("button", { name: "Actions" }).element();
				trigger.focus();
				await settle();
				await userEvent.keyboard("[ArrowDown]");
				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await vi.waitFor(() => expect(input).toHaveFocus());
				await userEvent.keyboard("[Escape]");
				expect(document.querySelector('[role="dialog"]')).toHaveAttribute("data-ending-style");
				// The closing popup is inert and focus is back on the trigger (owner Q39): a script
				// sends the key.
				expect(input.closest("[inert]")).not.toBe(null);

				dispatch(input, "keydown", { key });

				expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
				expect(trigger).toHaveAttribute("aria-expanded", "false");
			},
		);

		it.each([
			{ name: "an empty query", query: "", matches: 2 },
			{ name: "a query", query: "re", matches: 1 },
		])(
			"ignores text typed in the input while the popup animates out with $name",
			async ({ query, matches }) => {
				enableAnimations();
				injectStyle(`
          .filter-menu-exit-typing-test[data-ending-style] {
            animation: filter-menu-exit-typing-test 10s linear;
          }
          @keyframes filter-menu-exit-typing-test {
            from { opacity: 1; }
            to { opacity: 0; }
          }
        `);

				const onValueChange = vi.fn();
				await render(MenuFilterRootAMenu, {
					providerProps: { defaultValue: query, onValueChange },
					popupProps: { class: "filter-menu-exit-typing-test" },
					items: items("Rename", "Delete"),
				});

				const trigger = page.getByRole("button", { name: "Actions" }).element();
				trigger.focus();
				await settle();
				await userEvent.keyboard("[ArrowDown]");
				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await vi.waitFor(() => expect(input).toHaveFocus());
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem").elements()).toHaveLength(matches);
				});

				await userEvent.keyboard("[Escape]");
				expect(document.querySelector('[role="dialog"]')).toHaveAttribute("data-ending-style");
				// The closing popup is inert and focus is back on the trigger (owner Q39): a script
				// types instead.
				expect(input.closest("[inert]")).not.toBe(null);
				// The closing popup keeps showing the query it closed with.
				expect(input).toHaveValue(query);
				const changesBeforeTyping = onValueChange.mock.calls.map(([value, details]) => [
					value,
					details.reason,
				]);

				(input as HTMLInputElement).value = `${query}n`;
				dispatch(input, "input");

				expect(
					onValueChange.mock.calls.map(([value, details]) => [
						value,
						(details as MenuFilterProviderChangeEventDetails).reason,
					]),
				).toEqual(changesBeforeTyping);
				expect(input).toHaveValue(query);
				expect(page.getByRole("menuitem").elements()).toHaveLength(matches);
			},
		);

		it("highlights the first item while keeping input focus when opened with the keyboard", async () => {
			await render(MenuFilterRootAMenu, { items: items("Rename") });

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(input).not.toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);
		});

		it("marks the input focus-visible when the menu is opened with a pointer", async () => {
			await render(MenuFilterRootAMenu, { items: items("Rename") });

			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(input).toHaveAttribute("data-highlighted");
		});

		it("does not highlight the first item while closing from the trigger with a pointer", async () => {
			enableAnimations();
			injectStyle(`
        @keyframes filter-menu-pointer-close-test {
          to { opacity: 0; }
        }
        .filter-menu-pointer-close-test[data-ending-style] {
          animation: filter-menu-pointer-close-test 10s linear;
        }
      `);

			await render(MenuFilterRootAMenu, {
				popupProps: {
					"data-testid": "popup",
					class: "filter-menu-pointer-close-test",
				},
				items: items("Rename"),
			});

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			await userEvent.click(trigger);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			const item = page.getByRole("menuitem", { name: "Rename" }).element();
			expect(item).not.toHaveAttribute("data-highlighted");

			// Pressing the trigger can move focus before its close handler runs in Safari.
			trigger.focus();
			await settle();
			expect(item).not.toHaveAttribute("data-highlighted");
			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});
			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(item).not.toHaveAttribute("data-highlighted");

			// The exit runs for 10s, so re-check past the first frames of it.
			await nextFrame();
			await nextFrame();
			await settle();
			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(item).not.toHaveAttribute("data-highlighted");
		});

		it("keeps Home and End as caret keys until an item is highlighted", async () => {
			await render(MenuFilterRootAMenu, {
				providerProps: { defaultValue: "rename" },
				rootProps: { open: true },
				items: items("Rename"),
			});

			const input = page
				.getByRole("searchbox", {
					name: "Filter actions",
				})
				.element() as HTMLInputElement;
			await userEvent.click(input);
			input.setSelectionRange(3, 3);
			const prevented = trackKeyDefaults();

			await userEvent.keyboard("[Home]");
			expect(prevented()).toBe(false);
			expect(input.selectionStart).toBe(homeEndMoveCaret ? 0 : 3);
			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("[End]");
			expect(prevented()).toBe(false);
			expect(input.selectionStart).toBe(homeEndMoveCaret ? input.value.length : 3);
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("keeps Home and End as caret keys while the input is empty", async () => {
			await render(MenuFilterRootAMenu, {
				rootProps: { open: true },
				items: items("Rename", "Delete"),
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.click(input);

			await userEvent.keyboard("[End]");
			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("[Home]");
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("keeps the caret keys while a query is highlighted automatically", async () => {
			await render(MenuFilterRootAMenu, {
				providerProps: { autoHighlight: true },
				rootProps: { open: true },
				items: items("Rename", "Remove"),
			});

			const input = page
				.getByRole("searchbox", { name: "Filter actions" })
				.element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.keyboard("rem");
			const remove = page.getByRole("menuitem", { name: "Remove" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", remove.id);
			});

			const prevented = trackKeyDefaults();
			await userEvent.keyboard("[ArrowLeft]");
			expect(input.selectionStart).toBe(2);
			await userEvent.keyboard("[Home]");
			expect(prevented()).toBe(false);
			expect(input.selectionStart).toBe(homeEndMoveCaret ? 0 : 2);
			await userEvent.keyboard("[ArrowRight]");
			expect(input.selectionStart).toBe(homeEndMoveCaret ? 1 : 3);
			expect(input).toHaveAttribute("aria-activedescendant", remove.id);
		});

		it("keeps the caret keys after navigating to an item while the query is not empty", async () => {
			await render(MenuFilterRootAMenu, {
				rootProps: { open: true },
				items: items("Rename", "Remove"),
			});

			const input = page
				.getByRole("searchbox", { name: "Filter actions" })
				.element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.keyboard("re[ArrowDown]");
			const rename = page.getByRole("menuitem", { name: "Rename" }).element();
			expect(input).toHaveAttribute("aria-activedescendant", rename.id);

			const prevented = trackKeyDefaults();
			await userEvent.keyboard("[ArrowLeft]");
			expect(input.selectionStart).toBe(1);
			await userEvent.keyboard("[End]");
			expect(prevented()).toBe(false);
			expect(input.selectionStart).toBe(homeEndMoveCaret ? 2 : 1);
			expect(input).toHaveAttribute("aria-activedescendant", rename.id);
		});

		it("uses Home and End for list navigation after an item is highlighted", async () => {
			await render(MenuFilterRootAMenu, {
				rootProps: { open: true },
				items: items("Rename", "Duplicate", "Delete"),
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			const menuItems = page.getByRole("menuitem").elements();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown][ArrowDown]");

			await userEvent.keyboard("[Home]");
			expect(input).toHaveAttribute("aria-activedescendant", menuItems[0]?.id);

			await userEvent.keyboard("[End]");
			expect(input).toHaveAttribute("aria-activedescendant", menuItems[2]?.id);
		});

		it("focuses a click-opened filterable submenu input so typing filters the submenu", async () => {
			await render(MenuFilterRootANestedFilter, {
				submenuTriggerProps: { openOnHover: false },
				withDelete: true,
				submenuItems: ["Email", "Link"],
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

			await userEvent.keyboard("em");

			expect(submenuInput).toHaveValue("em");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Link" }).query()).toBe(null);
			});
			expect(page.getByRole("menuitem", { name: "Email" }).element()).toBeVisible();
			// The parent list did not filter: its own items are all still present.
			expect(page.getByRole("menuitem", { name: "Share" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Delete" }).element()).toBeVisible();
		});

		it("uses dialog semantics for a filterable submenu", async () => {
			await render(MenuFilterRootAFilterableSubmenu);
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();

			expect(submenuTrigger).toHaveAttribute("aria-haspopup", "dialog");

			await userEvent.hover(submenuTrigger);

			const popup = await vi.waitFor(() => page.getByRole("dialog").element());
			expect(submenuTrigger).toHaveAttribute("aria-controls", popup.id);
			expect(popup).toHaveAttribute("aria-labelledby", submenuTrigger.id);
		});
	});
});
