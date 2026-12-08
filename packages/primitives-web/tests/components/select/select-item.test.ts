// Select.Item: choosing it with a click or a key, its focus and highlight as keys and the pointer
// move, the disabled item, a null value in a multiple select, a selection kept while items move,
// where focus is after a click or its handler moved it, and its data-highlighted and data-selected.

import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectItemsInPositioner from "./fixtures/select-items-in-positioner.svelte";
import SelectReorderedGroup from "./fixtures/select-reordered-group.svelte";

const named = (...values: string[]) => values.map((value) => ({ value, label: value }));
const ONE_TWO = named("one", "two");
const ONE_TWO_THREE = named("one", "two", "three");
const ONE_DISABLED_TWO = [
	{ value: "one", label: "one" },
	{ value: "two", label: "two", props: { disabled: true } },
];

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const shown = () => page.getByTestId("value").element().textContent;

/** The demo, its Select.Value with a test id and no placeholder. */
function setup(props: ComponentProps<typeof SelectDemo> = {}) {
	return render(SelectDemo, {
		...props,
		valueProps: { "data-testid": "value", placeholder: undefined },
	});
}

/** Moves focus to `target` from a script: a click on the trigger would open it with the pointer. */
async function focus(target: ReturnType<typeof page.getByRole>) {
	(target.element() as HTMLElement).focus();
	await expect.element(target).toHaveFocus();
}

/** Opens the select from the keyboard, which highlights its selected or first item. */
async function openWithKeyboard() {
	await focus(trigger());
	await userEvent.keyboard("{Enter}");
}

describe("Select.Item", () => {
	describe("a click", () => {
		it("chooses the item and closes the popup", async () => {
			const onValueChange = vi.fn();
			await setup({ rootProps: { onValueChange }, items: named("a", "b") });
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);

			await userEvent.click(option("b"));

			expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
			await expect.poll(() => listbox().query()).toBe(null);
			expect(shown()).toBe("b");
		});

		it("chooses an item that sits right in the Positioner, which then closes", async () => {
			await render(SelectItemsInPositioner);
			const value = page.getByTestId("value");
			expect(value.element().textContent).toBe("");

			await userEvent.click(trigger());
			await userEvent.click(page.getByText("one"));

			await expect.poll(() => value.element().textContent).toBe("one");
			// With no Popup, no exit animation ends the close: the Positioner stays, closed.
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-closed");
		});

		it("calls the item's onclick once", async () => {
			const handleClick = vi.fn();
			await setup({
				items: [
					{ value: "one", label: "one", props: { onclick: handleClick } },
					{ value: "two", label: "two" },
				],
			});
			await userEvent.click(trigger());

			await userEvent.click(option("one"));

			await expect.poll(shown).toBe("one");
			expect(handleClick).toHaveBeenCalledOnce();
		});

		it("chooses an item the pointer didn't highlight", async () => {
			await setup({
				rootProps: { defaultOpen: true, highlightItemOnHover: false },
				items: ONE_TWO,
			});
			await expect.element(option("two")).not.toHaveAttribute("data-highlighted");

			await userEvent.click(option("two"));

			await expect.poll(shown).toBe("two");
		});

		it("chooses the item the pointer highlighted, once", async () => {
			const onValueChange = vi.fn();
			await setup({ rootProps: { onValueChange }, items: ONE_TWO_THREE });
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);
			await userEvent.hover(option("two"));
			// A move with a movement: Playwright's WebKit reports none for its own moves.
			dispatch(option("two"), "mousemove", { movementX: 1, movementY: 1 });
			await expect.element(option("two")).toHaveAttribute("data-highlighted");

			await userEvent.click(option("two"));

			await expect.poll(shown).toBe("two");
			expect(onValueChange).toHaveBeenCalledExactlyOnceWith("two", expect.anything());
		});

		it("ignores a generic virtual click on an item that isn't highlighted", async () => {
			await setup({
				rootProps: { defaultOpen: true, highlightItemOnHover: false },
				items: ONE_TWO,
			});
			await expect.element(option("two")).not.toHaveAttribute("data-highlighted");

			// A generic virtual click: a mouse event with no pointer type and a detail of 0. No real
			// input sends one, and a script's click() is a pointer event in Chromium.
			dispatch(option("two"), "click", { detail: 0 });
			await expect.element(listbox()).toBeVisible();

			expect(shown()).toBe("");
		});

		it("chooses an item after a typed search that ends with a Space", async () => {
			await setup({
				rootProps: { defaultOpen: true },
				items: [
					{ value: "one", label: "Item One" },
					{ value: "two", label: "Item Two" },
				],
			});
			// A script's focus: a click on the item would choose it.
			await focus(option("Item One"));

			await userEvent.keyboard("item t ");
			await expect.element(option("Item Two")).toHaveFocus();
			await userEvent.click(option("Item Two"));

			await expect.poll(shown).toBe("two");
		});

		it("keeps focus where its own click handler moved it", async () => {
			await render(SelectDemo, {
				rootProps: { multiple: true, modal: false },
				itemProps: {
					onclick: () => page.getByRole("button", { name: "Outside" }).element().focus(),
				},
			});
			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "Banana" }));

			await expect
				.element(page.getByRole("option", { name: "Banana" }))
				.toHaveAttribute("aria-selected", "true");
			await expect.element(page.getByRole("button", { name: "Outside" })).toHaveFocus();
		});

		it.each([{ press: "a click" }, { press: "Enter" }])(
			"keeps focus its own click handler moved as the popup closes after $press",
			async ({ press }) => {
				const outside = page.getByRole("button", { name: "Outside" });
				await setup({
					popupProps: { finalFocus: false },
					items: [
						{ value: "one", label: "one" },
						{ value: "two", label: "two", props: { onclick: () => outside.element().focus() } },
					],
				});
				await userEvent.click(trigger());
				await expect.poll(() => listbox().query()).not.toBe(null);

				if (press === "Enter") {
					await focus(option("two"));
					await userEvent.keyboard("{Enter}");
				} else {
					await userEvent.click(option("two"));
				}

				await expect.poll(() => listbox().query()).toBe(null);
				await expect.element(outside).toHaveFocus();
			},
		);

		it("has focus on the item by its release and its click, the press's own focus", async () => {
			let focusedAtMouseUp: Element | null = null;
			let focusedAtClick: Element | null = null;
			await setup({
				rootProps: { multiple: true, highlightItemOnHover: false },
				items: [
					{
						value: "one",
						label: "one",
						props: {
							onmouseup: () => (focusedAtMouseUp = document.activeElement),
							onclick: () => (focusedAtClick = document.activeElement),
						},
					},
				],
			});
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);
			await expect.element(option("one")).not.toHaveFocus();

			await userEvent.click(option("one"));

			await expect.element(option("one")).toHaveAttribute("aria-selected", "true");
			expect(focusedAtMouseUp).toBe(option("one").element());
			expect(focusedAtClick).toBe(option("one").element());
		});
	});

	describe("the keys", () => {
		it("move focus from item to item", async () => {
			await setup({ items: ONE_TWO_THREE });

			await openWithKeyboard();
			await expect.poll(() => listbox().query()).not.toBe(null);
			await expect.element(option("one")).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("two")).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("three")).toHaveFocus();
		});

		it("choose the focused item with Enter", async () => {
			await setup({ items: ONE_TWO });
			await openWithKeyboard();
			await expect.element(option("one")).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await expect.poll(shown).toBe("two");
		});

		it("move the highlight, and data-highlighted with it", async () => {
			await setup({ rootProps: { defaultValue: "a" }, items: named("a", "b") });
			await openWithKeyboard();
			await expect.element(option("a")).toHaveAttribute("data-highlighted", "");
			await expect.element(option("b")).not.toHaveAttribute("data-highlighted");
			await expect.element(option("a")).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(option("a")).not.toHaveAttribute("data-highlighted");
			await expect.element(option("b")).toHaveAttribute("data-highlighted", "");
		});
	});

	describe("when disabled", () => {
		it("still takes focus from the keys", async () => {
			await setup({ items: ONE_DISABLED_TWO });
			await focus(trigger());

			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("one")).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");

			await expect.element(option("two")).toHaveFocus();
		});

		it("isn't chosen by a click", async () => {
			const handleValueChange = vi.fn();
			await setup({ rootProps: { onValueChange: handleValueChange }, items: ONE_DISABLED_TWO });
			await userEvent.click(trigger());

			// Playwright waits for an aria-disabled element to be enabled: the click is forced.
			await userEvent.click(option("two"), { force: true });

			await expect.element(listbox()).toBeVisible();
			expect(handleValueChange).not.toHaveBeenCalled();
			expect(shown()).toBe("");
		});

		it("isn't chosen with Enter", async () => {
			const handleValueChange = vi.fn();
			await setup({ rootProps: { onValueChange: handleValueChange }, items: ONE_DISABLED_TWO });
			await focus(trigger());
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("one")).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("two")).toHaveFocus();

			await userEvent.keyboard("{Enter}");
			await expect.element(listbox()).toBeVisible();

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(shown()).toBe("");
		});

		it("is disabled by a disabled root, and its onclick isn't called", async () => {
			const handleClick = vi.fn();
			await setup({
				open: true,
				rootProps: { disabled: true },
				items: [{ value: "one", label: "one", props: { onclick: handleClick } }],
			});
			await expect.element(option("one")).toHaveAttribute("data-disabled");

			// Playwright waits for an aria-disabled element to be enabled: the click is forced.
			await userEvent.click(option("one"), { force: true });
			await expect.element(listbox()).toBeVisible();

			expect(handleClick).not.toHaveBeenCalled();
			expect(shown()).toBe("");
		});
	});

	it("takes focus when the popup opens on it as the selected item", async () => {
		await setup({ items: ONE_TWO_THREE });
		await userEvent.click(trigger());
		await userEvent.click(option("three"));
		await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

		await userEvent.click(trigger());

		await expect.element(option("three")).toHaveFocus();
	});

	it("shows data-selected once it is chosen", async () => {
		await setup({ items: named("a", "b") });
		await userEvent.click(trigger());
		await userEvent.click(option("a"));
		await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

		await userEvent.click(trigger());

		await expect.element(option("a")).toHaveAttribute("data-selected", "");
		await expect.element(option("b")).not.toHaveAttribute("data-selected");
	});

	it("starts unselected for a null value in a multiple select, and a click chooses it", async () => {
		const handleValueChange = vi.fn();
		// A multiple select the app hands `null`, as a value still loading.
		await setup({
			value: null,
			rootProps: { multiple: true, onValueChange: handleValueChange },
			items: ONE_TWO,
		});
		await userEvent.click(trigger());
		await expect.element(option("one")).toHaveAttribute("aria-selected", "false");

		await userEvent.click(option("one"));

		expect(handleValueChange).toHaveBeenCalledWith(["one"], expect.anything());
	});

	it("keeps its selection while the items of its group are inserted and reordered", async () => {
		const screen = await render(SelectReorderedGroup);

		await screen.rerender({ items: ["a", "b", "c"] });
		await expect.element(option("a")).toBeInTheDocument();
		expect(option("a").element()).not.toBe(null);

		await screen.rerender({ reversed: true });
		await expect.element(option("b")).toHaveAttribute("data-selected");

		await screen.rerender({ reversed: false });
		await expect.element(option("b")).toHaveAttribute("data-selected");
	});

	it("keeps the highlight when the pointer moves straight onto another item's content", async () => {
		await render(SelectDemo);
		await userEvent.click(trigger());
		const apple = page.getByRole("option", { name: "Apple" });
		await expect.element(apple).toBeVisible();
		// A move over the item with a movement: Playwright's WebKit reports none for its own moves.
		dispatch(apple, "mousemove", { movementX: 4, movementY: 2 });
		await expect.element(apple).toHaveAttribute("data-highlighted");

		// The leave toward another item's text, before any move over it: no real pointer stops there.
		const bananaText = page.getByRole("option", { name: "Banana" }).element().firstElementChild;
		dispatch(apple, "pointerleave", { pointerType: "mouse", relatedTarget: bananaText });

		await expect.element(apple).toHaveAttribute("data-highlighted");
	});
});
