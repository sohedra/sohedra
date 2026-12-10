// Menu.List: replays keys from an item that holds real focus and activates on Enter; clears the
// highlight when focus returns to the input from an item; keeps virtual focus on the input
// without making the list tabbable; keys on a focused list; reads an item id when navigating to…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuListFilterMenu from "./fixtures/menu-list-filter-menu.svelte";
import MenuListPlainMenu from "./fixtures/menu-list-plain-menu.svelte";
import MenuListTwoTriggers from "./fixtures/menu-list-two-triggers.svelte";

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("Menu.List", () => {
	it("replays keys from an item that holds real focus and activates on Enter", async () => {
		const onClick = vi.fn();
		await render(MenuListFilterMenu, {
			defaultOpen: true,
			items: [{ label: "Rename" }, { label: "Delete", onclick: onClick }],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown]");
		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		const del = page.getByRole("menuitem", { name: "Delete" }).element();
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);

		// A screen reader following `aria-activedescendant` moves real focus onto the item.
		rename.focus();
		await settle();
		await userEvent.keyboard("[ArrowDown]");

		await vi.waitFor(() => {
			expect(input).toHaveAttribute("aria-activedescendant", del.id);
		});
		expect(input).toHaveFocus();

		del.focus();
		await settle();
		await userEvent.keyboard("[Enter]");

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(input).toHaveValue("");
	});

	it("clears the highlight when focus returns to the input from an item", async () => {
		await render(MenuListFilterMenu, {
			defaultOpen: true,
			items: [{ label: "Rename" }, { label: "Delete" }],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown]");
		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);

		// A screen reader parks real focus on the item, then the user moves back to the input.
		rename.focus();
		await settle();
		input.focus();
		await settle();

		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(rename).not.toHaveAttribute("data-highlighted");
	});

	it('keeps the highlight when focus returns to the input with autoHighlight="always"', async () => {
		await render(MenuListFilterMenu, {
			defaultOpen: true,
			autoHighlight: "always",
			items: [{ label: "Rename" }, { label: "Delete" }],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveAttribute("aria-activedescendant", rename.id);
		});

		rename.focus();
		await settle();
		input.focus();
		await settle();

		expect(input).toHaveAttribute("aria-activedescendant", rename.id);
	});

	it("keeps virtual focus on the input without making the list tabbable", async () => {
		await render(MenuListFilterMenu, {
			open: true,
			triggerLabel: "Fruit",
			inputLabel: "Filter fruit",
			items: [{ label: "Apple" }, { label: "Banana" }],
		});

		const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
		const list = page.getByTestId("list").element();
		const apple = page.getByRole("menuitem", { name: "Apple" }).element();

		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		expect(list).not.toHaveAttribute("aria-hidden");
		expect(list).toHaveAttribute("tabindex", "-1");
		expect(apple).toHaveAttribute("tabindex", "-1");
		expect(apple).not.toHaveAttribute("aria-expanded");

		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() => {
			expect(input).toHaveAttribute("aria-activedescendant", apple.id);
		});
		expect(input).toHaveFocus();
	});

	describe("keys on a focused list", () => {
		function renderApp(onPress?: () => void) {
			return render(MenuListFilterMenu, {
				defaultOpen: true,
				triggerLabel: "Fruit",
				inputLabel: "Filter fruit",
				items: [{ label: "Apple", onclick: onPress }, { label: "Banana" }],
			});
		}

		// Focus the list takes from the input goes straight back to it, so start from focus that
		// reached the list another way, such as a screen reader or a touch press.
		function focusList(list: HTMLElement | SVGElement) {
			page.getByRole("searchbox", { name: "Filter fruit" }).element().blur();
			list.focus();
		}

		it("replays navigation keys on the input instead of scrolling", async () => {
			await renderApp();

			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			const list = page.getByTestId("list").element();
			const apple = page.getByRole("menuitem", { name: "Apple" }).element();

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			focusList(list);
			await settle();
			expect(list).toHaveFocus();

			const scrolls = dispatch(list, "keydown", { key: "ArrowDown" });

			expect(scrolls).toBe(false);
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", apple.id);
			});
			expect(input).toHaveFocus();
		});

		it("commits the highlighted item when Enter lands on the list", async () => {
			const onPress = vi.fn();
			await renderApp(onPress);

			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			const list = page.getByTestId("list").element();
			const apple = page.getByRole("menuitem", { name: "Apple" }).element();

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", apple.id);
			});

			focusList(list);
			await settle();
			dispatch(list, "keydown", { key: "Enter" });

			expect(onPress).toHaveBeenCalledTimes(1);
		});

		it("still closes the menu with Escape", async () => {
			await renderApp();

			const list = page.getByTestId("list").element();

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter fruit" }).element()).toHaveFocus();
			});
			focusList(list);
			await settle();
			dispatch(list, "keydown", { key: "Escape" });

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
		});

		it("hands typing keys back to the input", async () => {
			await renderApp();

			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			const list = page.getByTestId("list").element();

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			focusList(list);
			await settle();

			const types = dispatch(list, "keydown", { key: "z" });

			// Not canceled, so the native default action types into the refocused input.
			expect(types).toBe(true);
			expect(input).toHaveFocus();
		});
	});
});

describe("filterable menu list semantics", () => {
	function testMenu(props: { secondId?: string; orientation?: "horizontal" | "vertical" }) {
		return {
			defaultOpen: true,
			autoHighlight: "always" as const,
			orientation: props.orientation,
			items: [
				{ label: "First", id: "first-item" },
				{ label: "Second", id: props.secondId },
			],
		};
	}

	it("reads an item id when navigating to it", async () => {
		const view = await render(MenuListFilterMenu, testMenu({ secondId: "old-id" }));
		const input = page.getByRole("searchbox").element();
		await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", "first-item"));
		await vi.waitFor(() => expect(input).toHaveFocus());
		await view.rerender(testMenu({ secondId: "new-id" }));
		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", "new-id"));
	});

	it("exposes horizontal navigation on the menu instead of the dialog", async () => {
		await render(
			MenuListFilterMenu,
			testMenu({ orientation: "horizontal", secondId: "second-item" }),
		);
		const input = page.getByRole("searchbox").element();
		expect(page.getByRole("menu").element()).toHaveAttribute("aria-orientation", "horizontal");
		expect(page.getByRole("dialog").element()).not.toHaveAttribute("aria-orientation");
		await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", "first-item"));
		await vi.waitFor(() => expect(input).toHaveFocus());
		await userEvent.keyboard("[ArrowRight]");
		expect(input).toHaveAttribute("aria-activedescendant", "second-item");
	});

	describe("horizontal list without autoHighlight", () => {
		function horizontalMenu(defaultOpen?: boolean) {
			return {
				defaultOpen,
				orientation: "horizontal" as const,
				items: [
					{ label: "Alpha", id: "alpha" },
					{ label: "Apple", id: "apple" },
					{ label: "Beta", id: "beta" },
				],
			};
		}

		it("enters the results with the vertical arrows after typing", async () => {
			await render(MenuListFilterMenu, horizontalMenu(true));
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "p");
			await vi.waitFor(() => expect(page.getByText("Beta", { exact: true }).query()).toBe(null));

			// Left and Right keep moving the caret while nothing is highlighted.
			await userEvent.keyboard("[ArrowLeft]");
			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("[ArrowDown]");
			expect(input).toHaveAttribute("aria-activedescendant", "alpha");
			await userEvent.keyboard("[ArrowRight]");
			expect(input).toHaveAttribute("aria-activedescendant", "apple");
			await userEvent.keyboard("[ArrowLeft]");
			expect(input).toHaveAttribute("aria-activedescendant", "alpha");
		});

		it("enters the results from the end with ArrowUp", async () => {
			await render(MenuListFilterMenu, horizontalMenu(true));
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.keyboard("[ArrowUp]");
			expect(input).toHaveAttribute("aria-activedescendant", "beta");
		});

		it("highlights the first item when opened from the trigger with ArrowDown", async () => {
			await render(MenuListFilterMenu, horizontalMenu());
			const trigger = page.getByRole("button", { name: "Actions" }).element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("[ArrowDown]");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", "alpha"));
		});
	});
});

describe("<Menu.List /> in a plain menu", () => {
	it("takes the menu role and label from the popup", async () => {
		await render(MenuListPlainMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();

		await userEvent.click(trigger);

		const list = await vi.waitFor(() => page.getByTestId("list").element());
		expect(list).toHaveAttribute("role", "menu");
		expect(list).toHaveAttribute("aria-labelledby", trigger.id);
		expect(page.getByTestId("popup").element()).toHaveAttribute("role", "presentation");
		expect(page.getByTestId("popup").element()).not.toHaveAttribute("aria-labelledby");
		expect(trigger).toHaveAttribute("aria-controls", list.id);
	});

	it("updates the trigger when the open list changes its id", async () => {
		const view = await render(MenuListPlainMenu, { listId: "old-list" });
		const trigger = page.getByRole("button", { name: "Actions" }).element();

		await userEvent.click(trigger);
		await vi.waitFor(() => page.getByTestId("list").element());
		expect(trigger).toHaveAttribute("aria-controls", "old-list");

		await view.rerender({ listId: "new-list" });
		await vi.waitFor(() => {
			expect(trigger).toHaveAttribute("aria-controls", "new-list");
		});
	});

	it("renders the orientation on the list", async () => {
		await render(MenuListPlainMenu, { orientation: "horizontal" });

		await userEvent.click(page.getByRole("button", { name: "Actions" }).element());

		const list = await vi.waitFor(() => page.getByTestId("list").element());
		expect(list).toHaveAttribute("aria-orientation", "horizontal");
		expect(page.getByTestId("popup").element()).not.toHaveAttribute("aria-orientation");
	});

	it("navigates the items with the keyboard", async () => {
		await render(MenuListPlainMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();

		trigger.focus();
		await settle();
		await userEvent.keyboard("[Enter]");

		await vi.waitFor(() => {
			expect(page.getByTestId("item-1").element()).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");

		await vi.waitFor(() => {
			expect(page.getByTestId("item-2").element()).toHaveFocus();
		});
	});

	it("focuses the list rather than the presentational popup on a pointer open", async () => {
		await render(MenuListPlainMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();

		dispatch(trigger, "mousedown", { detail: 1 });
		dispatch(trigger, "click", { detail: 1 });

		const list = await vi.waitFor(() => page.getByTestId("list").element());
		await vi.waitFor(() => {
			expect(list).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");

		await vi.waitFor(() => {
			expect(page.getByTestId("item-1").element()).toHaveFocus();
		});
	});

	it("does not point an inactive trigger at the list", async () => {
		await render(MenuListTwoTriggers);
		const first = page.getByRole("button", { name: "First" }).element();
		const second = page.getByRole("button", { name: "Second" }).element();

		await userEvent.click(first);

		const list = await vi.waitFor(() => page.getByTestId("list").element());
		expect(first).toHaveAttribute("aria-controls", list.id);
		expect(second).not.toHaveAttribute("aria-controls");
	});

	it("enters the list from the end with ArrowUp after a pointer open without looping", async () => {
		await render(MenuListPlainMenu, {
			loopFocus: false,
			header: false,
			items: ["Rename", "Duplicate", "Delete"],
		});

		await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
		const list = await vi.waitFor(() => page.getByTestId("list").element());
		await vi.waitFor(() => {
			expect(list).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowUp]");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Delete" }).element()).toHaveFocus();
		});
	});
});
