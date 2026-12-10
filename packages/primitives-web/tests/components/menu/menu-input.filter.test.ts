// Menu.Input filtering: resets the input value once when the popup closes; leaves the uncontrolled
// query and visible items unchanged when a change is canceled; clears a positional highlight when a
// controlled query replaces the visible item; returns virtual focus to the parent input on Escape…

import type {} from "@sohedra/primitives-core/foundation/kernel";
// <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>: filtering
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import MenuFilterRootAMenu from "./fixtures/menu-filter-root-a-menu.svelte";
import MenuFilterRootBNested from "./fixtures/menu-filter-root-b-nested.svelte";
import MenuFilterRootBSimple from "./fixtures/menu-filter-root-b-simple.svelte";
import MenuFilterRootBVariants from "./fixtures/menu-filter-root-b-variants.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";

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

/** A filterable "Move to folder" submenu with its input and a "Documents" item. */
const folders = {
	label: "Move to folder",
	inputLabel: "Filter folders",
	items: ["Documents"],
};

const items = (...texts: string[]) => texts.map((text) => ({ text }));

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("resets the input value once when the popup closes", async () => {
			const onValueChange = vi.fn();

			await render(MenuFilterRootBSimple, {
				open: true,
				withCloseButton: true,
				rootProps: { modal: false },
				providerProps: { onValueChange },
			});
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter fruit" }).element(),
			);

			await userEvent.type(input, "app");
			onValueChange.mockClear();

			await userEvent.click(page.getByRole("button", { name: "Close" }).element());

			await vi.waitFor(() => {
				expect(onValueChange).toHaveBeenCalledTimes(1);
			});
			expect(onValueChange.mock.calls[0][0]).toBe("");
			expect(onValueChange.mock.calls[0][1].reason).toBe("popup-close");
		});

		it("leaves the uncontrolled query and visible items unchanged when a change is canceled", async () => {
			await render(MenuFilterRootBSimple, {
				open: true,
				withClear: true,
				items: ["Apple", "Banana"],
				providerProps: {
					defaultValue: "app",
					onValueChange: (_: string, eventDetails: { cancel(): void }) => eventDetails.cancel(),
				},
			});

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter fruit" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "Apple" }).element().id,
				);
			});

			expect(input).toHaveValue("app");
			expect(page.getByRole("menuitem", { name: "Apple" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);

			// Typing is rejected.
			await userEvent.type(input, "x", { skipClick: true });

			expect(input).toHaveValue("app");
			expect(page.getByRole("menuitem", { name: "Apple" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Apple" }).element().id,
			);

			// Clearing is rejected.
			await userEvent.click(page.getByLabelText("Clear filter", { exact: true }).element());

			expect(input).toHaveValue("app");
			expect(page.getByRole("menuitem", { name: "Apple" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Apple" }).element().id,
			);
		});

		it("clears a positional highlight when a controlled query replaces the visible item", async () => {
			const onAppleClick = vi.fn();
			const onValueChange = () => {};

			const view = await render(MenuFilterRootBSimple, {
				open: true,
				items: ["Apple", "Banana"],
				itemProps: { Apple: { onclick: onAppleClick } },
				providerProps: { value: "ban", onValueChange },
			});
			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "Banana" }).element().id,
				);
			});

			await view.rerender({ providerProps: { value: "app", onValueChange } });

			expect(page.getByRole("menuitem", { name: "Apple" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);
			expect(input).not.toHaveAttribute("aria-activedescendant");
			await userEvent.keyboard("[Enter]");
			expect(onAppleClick).not.toHaveBeenCalled();
		});

		it("returns virtual focus to the parent input on Escape and resumes filtering", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [folders],
				after: ["Rename"],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowRight]");

			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			await userEvent.keyboard("[Escape]");

			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

			await userEvent.type(parentInput, "ren");

			expect(parentInput).toHaveValue("ren");
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Move to folder" }).query()).toBe(null);
		});

		it("filters items and selects the active item while focus remains on the input", async () => {
			const onClick = vi.fn();
			await render(MenuFilterRootBSimple, {
				items: ["Apple", "Banana"],
				itemProps: { Banana: { onclick: onClick, closeOnClick: false } },
				listTestId: "list",
				emptyText: "No fruit found",
			});

			const trigger = page.getByRole("button", { name: "Fruit" }).element();
			await userEvent.click(trigger);

			const popup = await vi.waitFor(() => page.getByRole("dialog").element());
			const list = page.getByTestId("list").element();
			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();

			expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
			expect(popup).toContainElement(list);

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			const firstItem = page.getByText("Apple", { exact: true }).element();
			expect(firstItem).not.toHaveAttribute("data-highlighted");
			expect(input).not.toHaveAttribute("aria-activedescendant");

			await vi.waitFor(() => {
				expect(page.getByText("Apple", { exact: true }).element()).toHaveAttribute(
					"tabindex",
					"-1",
				);
			});
			await vi.waitFor(() => {
				expect(page.getByText("Banana", { exact: true }).element()).toHaveAttribute(
					"tabindex",
					"-1",
				);
			});

			await userEvent.type(input, "ban");

			expect(page.getByRole("menuitem", { name: "Apple" }).query()).toBe(null);
			expect(page.getByText("Banana", { exact: true }).element()).toBeVisible();

			await userEvent.keyboard("{ArrowDown}");

			expect(input).toHaveFocus();
			const activeItem = page.getByRole("menuitem", { name: "Banana" }).element();
			expect(activeItem).toHaveAttribute("data-highlighted", "");
			expect(activeItem).toHaveAttribute("tabindex", "-1");
			expect(input).toHaveAttribute("aria-activedescendant", activeItem.id);
			expect(popup).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{Enter}");

			expect(onClick).toHaveBeenCalledTimes(1);
		});

		it("disables filter controls when the root is disabled", async () => {
			await render(MenuFilterRootBSimple, {
				open: true,
				rootProps: { disabled: true },
				withClear: true,
				providerProps: { defaultValue: "a" },
			});

			expect(page.getByRole("searchbox", { name: "Filter fruit" }).element()).toBeDisabled();
			expect(page.getByLabelText("Clear filter", { exact: true }).element()).toBeDisabled();
		});

		it("uses an updated custom filter function", async () => {
			const startsWith = (item: string, query: string) => item.toLowerCase().startsWith(query);
			const endsWith = (item: string, query: string) => item.toLowerCase().endsWith(query);

			const view = await render(MenuFilterRootBSimple, {
				open: true,
				rootProps: { modal: false },
				items: ["Apple", "Banana"],
				providerProps: { filter: startsWith, defaultValue: "a" },
			});
			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			await userEvent.click(input);
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitem", { name: "Apple" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);

			await view.rerender({
				providerProps: { filter: endsWith, defaultValue: "a" },
			});
			await userEvent.click(input);
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitem", { name: "Apple" }).query()).toBe(null);
			expect(page.getByRole("menuitem", { name: "Banana" }).element()).toBeVisible();
		});

		it("filters each menu item variant without changing its role", async () => {
			await render(MenuFilterRootBVariants, { variant: "all" });

			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitemcheckbox", { name: "Banana" }).element()).not.toHaveAttribute(
				"aria-expanded",
			);
			expect(page.getByRole("menuitem", { name: "Apple" }).query()).toBe(null);

			await userEvent.clear(input);
			await userEvent.type(input, "cherry");
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitemradio", { name: "Cherry" }).element()).not.toHaveAttribute(
				"aria-expanded",
			);
			expect(page.getByRole("menuitemcheckbox", { name: "Banana" }).query()).toBe(null);

			await userEvent.clear(input);
			await userEvent.type(input, "date");
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitem", { name: "Date" }).element()).not.toHaveAttribute(
				"aria-expanded",
			);
			expect(page.getByRole("menuitemradio", { name: "Cherry" }).query()).toBe(null);
		});

		it("preserves uncontrolled checkbox state while the item is filtered out", async () => {
			await render(MenuFilterRootBVariants, { variant: "checkbox" });

			const input = page.getByRole("searchbox", { name: "Filter settings" }).element();
			const checkbox = page.getByRole("menuitemcheckbox", { name: "Show details" }).element();
			await userEvent.click(checkbox);
			expect(checkbox).toHaveAttribute("aria-checked", "false");

			await userEvent.type(input, "rename");
			expect(page.getByRole("menuitemcheckbox", { name: "Show details" }).query()).toBe(null);

			await userEvent.clear(input);
			expect(
				page.getByRole("menuitemcheckbox", { name: "Show details" }).element(),
			).toHaveAttribute("aria-checked", "false");
		});

		it("uses the configured locale for default matching", async () => {
			await render(MenuFilterRootAMenu, {
				providerProps: { defaultValue: "ı", locale: "tr" },
				rootProps: { open: true },
				items: items("Istanbul"),
			});

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Istanbul" }).element()).toBeVisible();
			});
		});
	});

	describe("consumer props", () => {
		// `Menu.Input` and `Menu.Popup` wrap an inner part, and `Menu.Trigger` merges the props the
		// filter publishes. Consumer props must be applied once, or every handler fires twice.
		it("runs a consumer handler once per interaction on each composed part", async () => {
			const onTriggerClick = vi.fn();
			const onInputKeyDown = vi.fn();
			const onPopupKeyDown = vi.fn();

			await render(MenuFilterRootCMenu, {
				triggerProps: { onclick: onTriggerClick },
				popupProps: { onkeydown: onPopupKeyDown },
				inputProps: {
					"aria-label": "Filter actions",
					onkeydown: onInputKeyDown,
				},
				items: ["Rename"],
			});

			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
			expect(onTriggerClick).toHaveBeenCalledTimes(1);

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			dispatch(input, "keydown", { key: "r" });

			// A printable key stays on the input: it must not reach the popup's handler.
			expect(onInputKeyDown).toHaveBeenCalledTimes(1);
			expect(onPopupKeyDown).toHaveBeenCalledTimes(0);

			// Escape is not consumed by the input, so it reaches the popup exactly once.
			dispatch(input, "keydown", { key: "Escape" });
			expect(onPopupKeyDown).toHaveBeenCalledTimes(1);
		});

		it("lets a consumer key handler on the input opt out of list navigation and activation", async () => {
			const onPress = vi.fn();
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				inputProps: {
					"aria-label": "Filter actions",
					onkeydown(event) {
						if (event.key === "ArrowUp" || event.key === "Enter") {
							event.preventSohedraHandler();
						}
					},
				},
				items: [{ text: "Rename", props: { onclick: onPress } }, "Delete"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			dispatch(input, "keydown", { key: "ArrowDown" });
			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "Rename" }).element().id,
				);
			});

			dispatch(input, "keydown", { key: "ArrowUp" });
			dispatch(input, "keydown", { key: "Enter" });

			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);
			expect(onPress).not.toHaveBeenCalled();
		});
	});
});
