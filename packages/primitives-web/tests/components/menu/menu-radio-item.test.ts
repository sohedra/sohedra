// Menu.RadioItem: throws when rendered outside Menu.RadioGroup; state management; prop:
// closeOnClick; prop: focusableWhenDisabled; can be focused but not interacted with when
// individual items are disabled…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuRadioGroupChangeEventDetails } from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuItemsRadioMenu from "./fixtures/menu-items-radio-menu.svelte";
import MenuItemsRadioOutsideGroup from "./fixtures/menu-items-radio-outside-group.svelte";

describe("Menu.RadioItem", () => {
	it("throws when rendered outside Menu.RadioGroup", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuItemsRadioOutsideGroup)).rejects.toThrow(
				"Sohedra: <Menu.RadioItem> must be placed within <Menu.RadioGroup>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("state management", () => {
		it("adds the state and ARIA attributes when selected", async () => {
			await render(MenuItemsRadioMenu, {
				withTrigger: true,
				groupProps: { defaultValue: 0 },
				items: [{ text: "Item", props: { value: 1 } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "true");
			expect(item).toHaveAttribute("data-checked", "");
		});

		it.each([{ key: "Space" }, { key: "Enter" }])(
			"selects the item when $key is pressed",
			async ({ key }) => {
				await render(MenuItemsRadioMenu, {
					withTrigger: true,
					withPopup: false,
					groupProps: { defaultValue: 0 },
					items: [{ text: "Item", props: { value: 1 } }],
				});

				const trigger = page.getByRole("button", { name: "Open" }).element();
				trigger.focus();
				await settle();
				await userEvent.keyboard("[ArrowDown]");
				const item = await vi.waitFor(() => page.getByRole("menuitemradio").element());

				await vi.waitFor(() => {
					expect(item).toHaveFocus();
				});

				await userEvent.keyboard(`[${key}]`);
				expect(item).toHaveAttribute("data-checked", "");
			},
		);

		it("does not select when Space is pressed during an active typeahead session", async () => {
			const onValueChange = vi.fn();
			await render(MenuItemsRadioMenu, {
				rootProps: { open: true },
				groupProps: { defaultValue: 0, onValueChange },
				items: [
					{ text: "Item One", props: { value: 1 } },
					{ text: "Item Two", props: { value: 2 } },
				],
			});

			const [itemOne, itemTwo] = page.getByRole("menuitemradio").elements() as [
				HTMLElement,
				HTMLElement,
			];

			itemOne!.focus();
			await settle();

			await userEvent.keyboard("Item T");

			await vi.waitFor(() => {
				expect(itemTwo).toHaveFocus();
			});

			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Space]");

			expect(onValueChange.mock.calls.length > 0).toBe(false);
			expect(itemTwo).toHaveAttribute("aria-checked", "false");
		});

		it("calls `onValueChange` when the item is clicked", async () => {
			const onValueChange = vi.fn();
			await render(MenuItemsRadioMenu, {
				withTrigger: true,
				groupProps: { defaultValue: 0, onValueChange },
				items: [{ text: "Item", props: { value: 1 } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe(1);
		});

		it("does not select when `onValueChange` cancels the event", async () => {
			await render(MenuItemsRadioMenu, {
				withTrigger: true,
				groupProps: {
					defaultValue: 0,
					onValueChange: (_: unknown, eventDetails: MenuRadioGroupChangeEventDetails) => {
						eventDetails.cancel();
					},
				},
				items: [{ text: "Item", props: { value: 1 } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "false");
			expect(item).not.toHaveAttribute("data-checked");
		});

		it("keeps the state when closed and reopened", async () => {
			await render(MenuItemsRadioMenu, {
				rootProps: { modal: false },
				withTrigger: true,
				keepMounted: true,
				groupProps: { defaultValue: 0 },
				items: [{ text: "Item", props: { value: 1 } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			await userEvent.click(trigger); // close the menu

			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});

			await userEvent.click(trigger); // reopen the menu

			const itemAfterReopen = await vi.waitFor(() => page.getByRole("menuitemradio").element());
			expect(itemAfterReopen).toHaveAttribute("aria-checked", "true");
			expect(itemAfterReopen).toHaveAttribute("data-checked", "");
		});
	});

	describe("prop: closeOnClick", () => {
		it("when `closeOnClick=true`, closes the menu when the item is clicked", async () => {
			await render(MenuItemsRadioMenu, {
				withTrigger: true,
				groupProps: { defaultValue: 0 },
				items: [{ text: "Item", props: { value: 1, closeOnClick: true } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("does not close the menu when the item is clicked by default", async () => {
			await render(MenuItemsRadioMenu, {
				withTrigger: true,
				groupProps: { defaultValue: 0 },
				items: [{ text: "Item", props: { value: 1 } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemradio").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).not.toBe(null);
		});
	});

	describe("prop: focusableWhenDisabled", () => {
		it("can be focused but not interacted with when a radio group is disabled", async () => {
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();
			const handleValueChange = vi.fn();
			const handlers = {
				onclick: handleClick,
				onkeydown: handleKeyDown,
				onkeyup: handleKeyUp,
			};

			await render(MenuItemsRadioMenu, {
				rootProps: { open: true },
				groupProps: {
					defaultValue: 0,
					disabled: true,
					onValueChange: handleValueChange,
				},
				items: [
					{ text: "one", props: { value: "one", ...handlers } },
					{ text: "two", props: { value: "two", ...handlers } },
				],
			});

			const [item1, item2] = page.getByRole("menuitemradio").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(item1).toHaveAttribute("data-disabled");
			expect(item2).toHaveAttribute("data-disabled");

			item1.focus();
			await settle();
			expect(item1).toHaveFocus();

			dispatch(item1, "keydown", { key: "Enter" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			dispatch(item1, "keyup", { key: "Space" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			dispatch(item1, "click");
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			dispatch(item1, "keydown", { key: "ArrowDown" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(item2).toHaveFocus();

			dispatch(item2, "keydown", { key: "Enter" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			dispatch(item2, "keyup", { key: "Space" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			dispatch(item2, "click");
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);
		});
	});

	it("can be focused but not interacted with when individual items are disabled", async () => {
		const handleClick = vi.fn();
		const handleKeyDown = vi.fn();
		const handleKeyUp = vi.fn();
		const handleValueChange = vi.fn();
		const handlers = {
			onclick: handleClick,
			onkeydown: handleKeyDown,
			onkeyup: handleKeyUp,
		};

		await render(MenuItemsRadioMenu, {
			rootProps: { open: true },
			groupProps: { defaultValue: 0, onValueChange: handleValueChange },
			items: [
				{ text: "one", props: { value: "one", ...handlers, disabled: true } },
				{ text: "two", props: { value: "two", ...handlers } },
			],
		});

		const [item1, item2] = page.getByRole("menuitemradio").elements() as [HTMLElement, HTMLElement];

		expect(item1).toHaveAttribute("data-disabled");
		expect(item2).not.toHaveAttribute("data-disabled");

		item1.focus();
		await settle();
		expect(item1).toHaveFocus();

		dispatch(item1, "keydown", { key: "Enter" });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		dispatch(item1, "keyup", { key: "Space" });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		dispatch(item1, "click");
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		dispatch(item1, "keydown", { key: "ArrowDown" });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(item2).toHaveFocus();

		dispatch(item2, "keydown", { key: "Enter" });
		expect(handleKeyDown.mock.calls.length).toBe(1);
		expect(handleClick.mock.calls.length).toBe(1);
		expect(handleValueChange.mock.calls.length).toBe(1);
		expect(handleValueChange.mock.calls[0]![0]).toBe("two");

		dispatch(item2, "keydown", { key: "ArrowDown" });
		await vi.waitFor(() => {
			expect(item1).toHaveFocus();
		});
	});
});
