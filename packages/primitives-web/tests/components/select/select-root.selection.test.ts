// Select.Root's selection: with `multiple`, choosing and unchoosing items with the popup open, a
// value the app changes and the selected item the popup opens on; and a value that follows the items.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const ABC = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
	{ value: "c", label: "c" },
];
const letters = (...values: string[]) => values.map((value) => ({ value, label: value }));
const USERS = [
	{ id: 1, name: "Alice" },
	{ id: 2, name: "Bob" },
];

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });

/** Moves focus to the trigger from a script: a click would open it. */
async function focus() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

/** Closes the select with Escape and waits for its popup to go. */
async function close() {
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => listbox().query()).toBe(null);
}

describe("Select.Root", () => {
	describe("with multiple", () => {
		it("chooses each item clicked and stays open", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { multiple: true, onValueChange: handleValueChange },
				value: [],
				items: ABC,
			});

			await userEvent.click(trigger());
			await userEvent.click(option("a"));
			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			expect(handleValueChange.mock.calls[0][0]).toEqual(["a"]);

			await userEvent.click(option("b"));
			await expect.element(option("b")).toHaveAttribute("data-selected", "");
			expect(handleValueChange.mock.calls[1][0]).toEqual(["a", "b"]);
			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			expect(listbox().query()).not.toBe(null);
		});

		it("unchooses an item clicked again", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { multiple: true, onValueChange: handleValueChange },
				value: ["a", "b"],
				items: ABC,
			});
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			await expect.element(option("b")).toHaveAttribute("data-selected", "");

			await userEvent.click(option("a"));

			await expect.element(option("a")).not.toHaveAttribute("data-selected");
			expect(handleValueChange.mock.calls[0][0]).toEqual(["b"]);
			await expect.element(option("b")).toHaveAttribute("data-selected", "");
		});

		it("stays open as items are chosen", async () => {
			await render(SelectDemo, { rootProps: { multiple: true }, items: ABC });
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);

			await userEvent.click(option("a"));
			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			expect(listbox().query()).not.toBe(null);
			await userEvent.click(option("b"));
			await expect.element(option("b")).toHaveAttribute("data-selected", "");

			expect(listbox().query()).not.toBe(null);
		});

		it("closes once an item is chosen without multiple", async () => {
			await render(SelectDemo, { rootProps: { multiple: false }, items: ABC });
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);

			await userEvent.click(option("a"));

			await expect.poll(() => listbox().query()).toBe(null);
		});

		it("shows each value of a defaultValue list as selected", async () => {
			await render(SelectDemo, {
				rootProps: { multiple: true, defaultValue: ["a", "c"] },
				items: ABC,
			});

			await userEvent.click(trigger());

			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
			await expect.element(option("c")).toHaveAttribute("data-selected", "");
		});

		it("follows a value the app narrows while open", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true },
				value: ["a", "b"],
				items: ABC,
			});
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			await expect.element(option("b")).toHaveAttribute("data-selected", "");

			await screen.rerender({ value: ["b"] });

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it("follows a value the app widens while open", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true },
				value: ["a"],
				items: ABC,
			});
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-selected", "");

			await screen.rerender({ value: ["a", "b", "c"] });

			await expect.element(option("a")).toHaveAttribute("data-selected", "");
			await expect.element(option("b")).toHaveAttribute("data-selected", "");
			await expect.element(option("c")).toHaveAttribute("data-selected", "");
		});

		it("passes the item first and the chosen value second to isItemEqualToValue", async () => {
			type Sourced = { id: number; name: string; source: string };
			await render(SelectDemo, {
				rootProps: {
					multiple: true,
					defaultOpen: true,
					defaultValue: [{ id: 2, name: "Bob", source: "selected" }],
					itemToStringLabel: (item: { name: string }) => item.name,
					itemToStringValue: (item: { id: number }) => String(item.id),
					isItemEqualToValue: (item: Sourced, value: Sourced) =>
						item.id === value.id && item.source === "item" && value.source === "selected",
				},
				items: USERS.map((user) => ({ value: { ...user, source: "item" }, label: user.name })),
			});
			await expect.element(option("Bob")).toHaveAttribute("data-selected", "");

			await userEvent.click(option("Bob"));

			await expect.element(option("Bob")).not.toHaveAttribute("data-selected");
		});

		it("never hands isItemEqualToValue the whole value list", async () => {
			const items = [
				{ value: "a", label: "a" },
				{ value: "b", label: "b" },
			];
			const isItemEqualToValue = vi.fn((a: { value: string }, b: { value: string }) => {
				if (Array.isArray(b)) {
					throw new Error("isItemEqualToValue received the value array");
				}
				return a.value === b.value;
			});
			await render(SelectDemo, {
				rootProps: { multiple: true, defaultOpen: true, defaultValue: [], isItemEqualToValue },
				items: items.map((item) => ({ value: item, label: item.label })),
			});

			expect(trigger().element()).not.toBeNull();
			await expect.poll(() => page.getByRole("option").all()).toHaveLength(2);
			expect(isItemEqualToValue).not.toHaveBeenCalledWith(expect.anything(), expect.any(Array));
		});

		describe("when the items change", () => {
			it("drops the values of removed items and keeps the rest", async () => {
				const screen = await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["a", "c"] },
					items: ABC,
				});
				await userEvent.click(trigger());
				await expect.element(option("a")).toHaveAttribute("data-selected", "");
				await expect.element(option("c")).toHaveAttribute("data-selected", "");
				await close();

				// Removing one selected item keeps the rest.
				await screen.rerender({ items: letters("a", "b") });
				await userEvent.click(trigger());
				await expect.element(option("a")).toHaveAttribute("data-selected", "");
				expect(option("c").query()).toBe(null);
				await close();

				// Removing the last one empties the selection.
				await screen.rerender({ items: letters("b") });
				await userEvent.click(trigger());
				await expect.element(option("b")).not.toHaveAttribute("data-selected");
			});

			it("drops the value of an item replaced without changing the item count", async () => {
				const onValueChange = vi.fn();
				const screen = await render(SelectDemo, {
					rootProps: { multiple: true, defaultOpen: true, onValueChange },
					value: ["a", "c"],
					items: ABC,
				});
				await expect.element(option("a")).toHaveAttribute("data-selected", "");
				await expect.element(option("c")).toHaveAttribute("data-selected", "");

				await screen.rerender({ items: letters("a", "b", "d") });

				await expect.poll(() => onValueChange.mock.lastCall?.[0]).toEqual(["a"]);
				await expect.element(option("a")).toHaveAttribute("data-selected", "");
				await expect.element(option("d")).not.toHaveAttribute("data-selected");
			});

			it("keeps its value when items are added and none chosen is removed", async () => {
				const handleValueChange = vi.fn();
				const screen = await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["a"], onValueChange: handleValueChange },
					items: letters("a", "b"),
				});
				await screen.rerender({ open: true });
				await expect.element(option("a")).toHaveAttribute("data-selected", "");

				await screen.rerender({ open: true, items: ABC });
				await expect.poll(() => option("c").query()).not.toBe(null);

				// Growing the list doesn't rewrite a still-valid selection.
				expect(handleValueChange).not.toHaveBeenCalled();
				await expect.element(option("a")).toHaveAttribute("data-selected", "");
			});
		});

		describe("the item it opens on", () => {
			it("highlights the first selected item in the order rendered, not the value's", async () => {
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["b", "a", "c"] },
					items: ABC,
				});

				await userEvent.click(trigger());

				await expect.element(option("a")).toHaveAttribute("data-highlighted");
				await expect.element(option("b")).not.toHaveAttribute("data-highlighted");
				await expect.element(option("c")).not.toHaveAttribute("data-highlighted");
			});

			it("keeps the highlight on an item the pointer chooses and unchooses", async () => {
				await render(SelectDemo, { rootProps: { multiple: true }, value: ["a"], items: ABC });
				await userEvent.click(trigger());

				await userEvent.click(option("b"));
				await expect.element(option("b")).toHaveAttribute("data-highlighted");
				await userEvent.click(option("b"));

				await expect.element(option("b")).toHaveAttribute("data-highlighted");
			});

			it("keeps the highlight on an item unchosen with the keyboard", async () => {
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["b", "c"] },
					items: ABC,
				});
				await userEvent.click(trigger());
				await expect.element(option("b")).toHaveAttribute("data-highlighted");
				await expect.element(option("b")).toHaveFocus();

				await userEvent.keyboard("{Enter}");

				await expect.element(option("b")).toHaveAttribute("aria-selected", "false");
				await expect.element(option("b")).toHaveAttribute("data-highlighted");
			});

			it("takes the next selected item once the item value it opened on changes in place", async () => {
				const screen = await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["a", "c"] },
					inPlace: true,
					items: ABC,
				});
				// The list mounts on the first open and stays mounted: the change below is in place.
				await userEvent.click(trigger());
				await expect.element(option("a")).toBeVisible();
				await userEvent.keyboard("{Escape}");
				await expect.poll(() => listbox().query()).toBe(null);

				await screen.rerender({ items: letters("x", "b", "c") });
				await userEvent.click(trigger());

				await expect.element(option("c")).toHaveAttribute("data-highlighted");
				await expect.element(option("x")).not.toHaveAttribute("data-highlighted");
			});

			it("takes the next selected item once the item it opened on leaves the list", async () => {
				const screen = await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["a", "b", "c"] },
					items: ABC,
				});
				await userEvent.click(trigger());
				await expect.element(option("a")).toBeVisible();
				await userEvent.keyboard("{Escape}");
				await expect.poll(() => listbox().query()).toBe(null);

				await screen.rerender({ items: letters("b", "c") });
				await userEvent.click(trigger());

				await expect.element(option("b")).toHaveAttribute("data-highlighted");
				await expect.element(option("c")).not.toHaveAttribute("data-highlighted");
			});

			it("takes an earlier item once a new isItemEqualToValue matches the new value", async () => {
				const options = [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }];
				const props = (value: { id: number }[]) => ({
					rootProps: {
						multiple: true,
						isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
					},
					value,
					format: () => "value",
					items: options.map((entry) => ({ value: entry, label: `opt-${entry.id}` })),
				});
				const screen = await render(SelectDemo, props([{ id: 2 }, { id: 3 }]));
				await userEvent.click(trigger());
				await expect.element(option("opt-2")).toHaveAttribute("data-highlighted");
				await userEvent.keyboard("{Escape}");
				await expect.poll(() => listbox().query()).toBe(null);

				await screen.rerender(props([{ id: 0 }, { id: 1 }]));
				await userEvent.click(trigger());

				await expect.element(option("opt-0")).toHaveAttribute("data-highlighted");
				await expect.element(option("opt-1")).not.toHaveAttribute("data-highlighted");
			});

			it("opens on the first selected item with the keyboard", async () => {
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["b", "c"] },
					items: ABC,
				});
				await userEvent.tab();
				await expect.element(trigger()).toHaveFocus();

				await userEvent.keyboard("{ArrowDown}");

				await expect.element(option("b")).toHaveAttribute("data-highlighted");
				await expect.element(option("c")).not.toHaveAttribute("data-highlighted");
			});

			it("moves with the arrow keys from the item it opened on", async () => {
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["b", "c"] },
					items: letters("a", "b", "c", "d"),
				});
				await userEvent.click(trigger());
				await expect.element(option("b")).toHaveAttribute("data-highlighted");
				// Focus reaches the item a frame later; keys sent before are lost.
				await expect.element(option("b")).toHaveFocus();

				await userEvent.keyboard("{ArrowDown}");
				await expect.element(option("c")).toHaveAttribute("data-highlighted");
				await userEvent.keyboard("{ArrowUp}");

				await expect.element(option("b")).toHaveAttribute("data-highlighted");
			});

			it("opens on the first selected item in the order rendered across groups", async () => {
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["spinach", "plum"] },
					groups: [
						{ label: "Vegetables", items: letters("artichoke", "spinach") },
						{ label: "Fruits", items: letters("apple", "plum") },
					],
				});

				await userEvent.click(trigger());

				await expect.element(option("spinach")).toHaveAttribute("data-highlighted");
				await expect.element(option("plum")).not.toHaveAttribute("data-highlighted");
			});

			it("scrolls the first selected item into view", async ({ onTestFinished }) => {
				const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
				onTestFinished(() => scrollIntoView.mockRestore());
				await render(SelectDemo, {
					rootProps: { multiple: true, defaultValue: ["item 80", "item 90"] },
					// Aligned positioning translates the popup instead of scrolling the list.
					positionerProps: { alignItemWithTrigger: false },
					popupProps: { style: "max-height: 200px; overflow-y: auto" },
					items: Array.from({ length: 100 }, (_, index) => ({
						value: `item ${index}`,
						label: `item ${index}`,
					})),
				});
				scrollIntoView.mockClear();

				await userEvent.click(trigger());
				const selectedItem = option("item 80");

				await expect.element(selectedItem).toHaveAttribute("data-highlighted");
				await expect.poll(() => scrollIntoView.mock.contexts).toContain(selectedItem.element());
			});

			it("lines the first selected item up with the trigger when aligned", async () => {
				const options = Array.from({ length: 40 }, (_, index) => `opt-${index}`);
				await render(SelectDemo, {
					style: "padding-top: 120px; padding-left: 32px",
					rootProps: { multiple: true, defaultValue: ["opt-10", "opt-30"] },
					triggerProps: { style: "width: 160px; height: 36px" },
					popupProps: { style: "max-height: none; min-height: 100px" },
					items: letters(...options),
				});

				await userEvent.click(trigger());
				const anchorItem = option("opt-10");
				await expect.element(anchorItem).toHaveAttribute("data-highlighted");
				await expect.element(page.getByTestId("popup")).toHaveAttribute("data-side", "none");

				const center = (element: Element) => {
					const rect = element.getBoundingClientRect();
					return rect.top + rect.height / 2;
				};
				await expect
					.poll(() => Math.abs(center(anchorItem.element()) - center(trigger().element())))
					.toBeLessThanOrEqual(1);
			});
		});
	});

	describe("when the items change", () => {
		/** The demo with no placeholder: an empty value shows as no text. */
		const renderSelect = (props: Parameters<typeof render<typeof SelectDemo>>[1]) =>
			render(SelectDemo, { placeholder: "", ...props });

		it("drops a value whose item is removed, and keeps it dropped when the item returns", async () => {
			const screen = await renderSelect({ value: "a", items: ABC });
			await focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("a")).toHaveAttribute("data-selected");
			await expect.element(trigger()).toHaveTextContent("a");

			await screen.rerender({ items: letters("b", "c") });
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
			await screen.rerender({ items: ABC });

			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it.each([
			{ name: "the selected item is replaced", next: letters("a", "b", "d") },
			{ name: "every item is replaced", next: letters("x", "y", "z") },
		])("resets the value when $name and the item count is unchanged", async ({ next }) => {
			const onValueChange = vi.fn();
			const screen = await renderSelect({ value: "c", rootProps: { onValueChange }, items: ABC });
			await expect.element(trigger()).toHaveTextContent("c");
			// The items register once the popup has mounted.
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			await screen.rerender({ items: next });

			await expect.poll(() => onValueChange.mock.lastCall?.[0]).toBe(null);
			await expect.element(trigger()).not.toHaveTextContent("c");
		});

		it("keeps the value when the items are only reordered", async () => {
			const onValueChange = vi.fn();
			const screen = await renderSelect({ value: "c", rootProps: { onValueChange }, items: ABC });
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			await screen.rerender({ items: letters("c", "a", "b") });

			await expect.element(option("c")).toHaveAttribute("data-selected", "");
			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(trigger()).toHaveTextContent("c");
		});

		it("goes back to defaultValue when the chosen item is removed", async () => {
			const screen = await renderSelect({ rootProps: { defaultValue: "b" }, items: ABC });
			await userEvent.click(trigger());
			await userEvent.click(option("c"));

			await screen.rerender({ items: letters("a", "b") });
			await expect.element(trigger()).toHaveTextContent("b");
			await userEvent.click(trigger());

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
		});

		it("opens with nothing selected once the app's value has lost its item", async () => {
			const screen = await renderSelect({ value: "c", items: ABC });
			await expect.element(trigger()).toHaveTextContent("c");

			await screen.rerender({ items: letters("a", "b") });
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			// Opening doesn't break, and no option is selected: the value left the list.
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
		});

		it("falls back to null when the chosen and the default items are both removed", async () => {
			const screen = await renderSelect({ rootProps: { defaultValue: "b" }, items: ABC });
			await userEvent.click(trigger());
			await userEvent.click(option("c"));

			await screen.rerender({ items: letters("a", "c") });
			await screen.rerender({ items: letters("a") });

			// No fallback remains: the value resets to null.
			await expect.element(trigger()).toHaveTextContent("");
			await userEvent.click(trigger());
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it("falls back to null when the app's item and the others after it are removed", async () => {
			const screen = await renderSelect({ value: "c", items: ABC });

			await screen.rerender({ items: letters("a", "c") });
			await screen.rerender({ items: letters("a") });
			await userEvent.click(trigger());

			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		describe("when they are emptied", () => {
			const mounted = () => page.getByRole("option", { includeHidden: true }).all();

			it("resets the value, and changes nothing when they come back", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					placeholder: "Pick one",
					rootProps: { defaultValue: "b", onValueChange },
					items: ABC,
				});
				// The trigger's focus mounts the items.
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.rerender({ items: [] });
				await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
				expect(onValueChange.mock.calls[0][0]).toBe(null);
				await expect.element(trigger()).toHaveTextContent("Pick one");

				// Items coming back are a first render: nothing is reconciled.
				await screen.rerender({ items: ABC });
				await expect.poll(mounted).toHaveLength(3);
				await nextTask();
				expect(onValueChange).toHaveBeenCalledTimes(1);
			});

			it("empties a multiple value", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					rootProps: { multiple: true, defaultValue: ["a", "c"], onValueChange },
					items: ABC,
				});
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.rerender({ items: [] });

				await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
				expect(onValueChange.mock.calls[0][0]).toEqual([]);
			});

			it("reports no change when the select unmounts", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					rootProps: { defaultValue: "b", onValueChange },
					items: ABC,
				});
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.unmount();
				await nextTask();

				expect(onValueChange).not.toHaveBeenCalled();
			});
		});
	});
});
