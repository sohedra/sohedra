// Combobox.Item (selection): opens with an empty input and highlights the first selected item
// (input inside popup); anchors the highlight to the first selected item in rendered order
// regardless of value order; anchors the highlight to the first selected item with individually…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

const spec = (value: string) => ({ value, text: value });

/** The `MultiplePopupCombobox`. */
function popupTree(
	props: {
		items?: readonly string[];
		defaultValue?: string[];
		onItemHighlighted?: (...args: unknown[]) => void;
	} = {},
) {
	const { items = fruits, defaultValue = ["apple", "banana"], onItemHighlighted } = props;
	return {
		items,
		rootProps: { multiple: true, defaultValue, onItemHighlighted },
		keyed: true,
		inputInside: true,
		withTrigger: true,
		withProbe: true,
	};
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("selection behavior", () => {
		describe("multiple", () => {
			it("opens with an empty input and highlights the first selected item (input inside popup)", async () => {
				const onItemHighlighted = vi.fn();
				await render(ComboboxTree, popupTree({ onItemHighlighted }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				const appleItem = page.getByRole("option", { name: "apple" }).element();
				const bananaItem = page.getByRole("option", { name: "banana" }).element();

				expect(input).toHaveValue("");
				expect(appleItem).toHaveAttribute("aria-selected", "true");
				expect(bananaItem).toHaveAttribute("aria-selected", "true");
				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", appleItem.id);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("0");
				});
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"apple",
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
			});

			it("anchors the highlight to the first selected item in rendered order regardless of value order", async () => {
				// `apple` renders first but sits in the middle of the value array, so neither end of
				// that array points at it and only the rendered order does.
				await render(ComboboxTree, popupTree({ defaultValue: ["banana", "apple", "cherry"] }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				const appleItem = page.getByRole("option", { name: "apple" }).element();

				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", appleItem.id);
				});
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(page.getByRole("option", { name: "cherry" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("anchors the highlight to the first selected item with individually rendered items", async () => {
				await render(ComboboxTree, {
					rendered: fruits.map((value) => ({ ...spec(value), key: value })),
					rootProps: { multiple: true, defaultValue: ["banana", "apple", "cherry"] },
				});

				const input = page.getByTestId("input").element();
				await userEvent.click(input);
				const appleItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "apple" }).element(),
				);

				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", appleItem.id);
				});
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(page.getByRole("option", { name: "cherry" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("anchors to the first selected item in rendered order across groups", async () => {
				// `spinach` renders first but is not the last value, so anchoring to the rendered order
				// and anchoring to the end of the value array give different answers.
				await render(ComboboxTree, {
					groups: [
						{ label: "Vegetables", items: ["artichoke", "spinach"] },
						{ label: "Fruits", items: ["apple", "plum"] },
					],
					rootProps: { multiple: true, defaultValue: ["spinach", "plum"] },
				});

				const input = page.getByTestId("input").element();
				await userEvent.click(input);

				const spinachItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "spinach" }).element(),
				);
				await vi.waitFor(() => {
					expect(spinachItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", spinachItem.id);
				});
				expect(page.getByRole("option", { name: "plum" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("keeps the highlight on an item a controlled value refused to select", async () => {
				// A controlled consumer may decline the change without calling `cancel()`. The query
				// still clears, and the highlight stays on the item that was pressed, matching what
				// happens when the same item is pressed without a query active.
				await render(ComboboxTree, {
					items: fruits,
					keyed: true,
					rootProps: { multiple: true, value: ["apple"], onValueChange: () => {} },
					inputInside: true,
					withTrigger: true,
					withValue: true,
				});

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "banana");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
				});

				await userEvent.click(page.getByRole("option", { name: "banana" }).element());
				await vi.waitFor(() => {
					expect(input).toHaveValue("");
				});

				const bananaItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("data-highlighted");
				});
				expect(bananaItem).toHaveAttribute("aria-selected", "false");
				expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("anchors to the first selected item when opened with the keyboard", async () => {
				await render(ComboboxTree, popupTree({ defaultValue: ["banana", "cherry"] }));

				const trigger = page.getByTestId("trigger").element();
				await userEvent.keyboard("{Tab}");
				expect(trigger).toHaveFocus();
				await userEvent.keyboard("{ArrowDown}");

				const bananaItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("data-highlighted");
				});
				expect(page.getByRole("option", { name: "cherry" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("continues arrow navigation from the anchor rather than the top of the list", async () => {
				await render(ComboboxTree, popupTree({ defaultValue: ["banana", "cherry"] }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				// Focus reaches the input asynchronously. Keys sent before it lands are lost.
				await vi.waitFor(() => {
					expect(input).toHaveFocus();
				});
				const bananaItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("data-highlighted");
				});

				// The next item after the anchor, not `apple` at the top.
				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "cherry" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});

				await userEvent.keyboard("{ArrowUp}");
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("data-highlighted");
				});
			});

			it("keeps the toggled item highlighted when selecting with the keyboard while filtering", async () => {
				await render(ComboboxTree, popupTree());

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "cherry");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "cherry" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});

				await userEvent.keyboard("{Enter}");
				await vi.waitFor(() => {
					expect(input).toHaveValue("");
				});

				const cherryItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "cherry" }).element(),
				);
				await vi.waitFor(() => {
					expect(cherryItem).toHaveAttribute("data-highlighted");
				});
				expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("moves the anchor when the anchor item value changes", async () => {
				const anchorTree = (replaceApple: boolean) => ({
					rendered: [replaceApple ? "date" : "apple", "banana", "cherry"].map(spec),
					rootProps: { multiple: true, defaultValue: ["apple", "cherry"] },
					withProbe: true,
					portalProps: { keepMounted: true },
				});

				const view = await render(ComboboxTree, anchorTree(false));

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("0");
				});

				await view.rerender(anchorTree(true));

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("2");
				});
			});

			it("moves the anchor to the next selected item when the anchor item leaves the list", async () => {
				const anchorTree = (hideApple: boolean) => ({
					rendered: (hideApple ? ["banana", "cherry"] : fruits).map((value) => ({
						...spec(value),
						key: value,
					})),
					rootProps: { multiple: true, defaultValue: ["apple", "cherry"] },
					withProbe: true,
					portalProps: { keepMounted: true },
				});

				const view = await render(ComboboxTree, anchorTree(false));

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("0");
				});

				await view.rerender(anchorTree(true));

				// `banana` now occupies index 0 but is not selected, so `cherry` takes the anchor.
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("1");
				});
			});

			it("restores the anchor rather than the toggled item when deselecting while filtering", async () => {
				await render(ComboboxTree, popupTree());

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "banana");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
				});

				await userEvent.click(page.getByRole("option", { name: "banana" }).element());
				await vi.waitFor(() => {
					expect(input).toHaveValue("");
				});

				const appleItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "apple" }).element(),
				);
				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(page.getByTestId("active-index").element()).toHaveTextContent("0");
			});

			it("restores the highlight to the first selected item when clearing (input inside popup)", async () => {
				const onItemHighlighted = vi.fn();
				await render(ComboboxTree, popupTree({ onItemHighlighted }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "banana");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
				});

				onItemHighlighted.mockClear();
				await userEvent.clear(input);

				const appleItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "apple" }).element(),
				);
				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", appleItem.id);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("0");
				});
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"apple",
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
				expect(onItemHighlighted).toHaveBeenCalledTimes(1);
			});

			it("keeps the popup open and highlights the newly selected item after clearing its query", async () => {
				const onItemHighlighted = vi.fn();
				await render(ComboboxTree, popupTree({ defaultValue: ["apple"], onItemHighlighted }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				await userEvent.type(input, "cherry");
				const cherryItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "cherry" }).element(),
				);

				onItemHighlighted.mockClear();
				await userEvent.click(cherryItem);

				await vi.waitFor(() => {
					expect(input).toHaveValue("");
				});
				expect(page.getByRole("listbox").element()).not.toBe(null);
				expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
					"aria-selected",
					"true",
				);
				await vi.waitFor(() => {
					expect(cherryItem).toHaveAttribute("aria-selected", "true");
				});
				await vi.waitFor(() => {
					expect(cherryItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", cherryItem.id);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("2");
				});
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"cherry",
						expect.objectContaining({ reason: REASONS.none, index: 2 }),
					);
				});
			});

			it("keeps the toggled item highlighted when deselecting a selected item", async () => {
				await render(ComboboxTree, popupTree());

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				const appleItem = page.getByRole("option", { name: "apple" }).element();
				const bananaItem = page.getByRole("option", { name: "banana" }).element();

				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				// `user.click` moves onto the item without movement, which WebKit doesn't count.
				await userEvent.hover(bananaItem);
				dispatch(bananaItem, "mousemove", { movementX: 1, movementY: 1 });
				await userEvent.click(bananaItem);

				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("aria-selected", "false");
				});
				expect(page.getByRole("listbox").element()).not.toBe(null);
				expect(appleItem).toHaveAttribute("aria-selected", "true");
				expect(appleItem).not.toHaveAttribute("data-highlighted");
				expect(bananaItem).toHaveAttribute("data-highlighted");
				expect(input).toHaveAttribute("aria-activedescendant", bananaItem.id);
				expect(page.getByTestId("active-index").element()).toHaveTextContent("1");
			});

			it("clears the highlight when filtering deselects the only selected item", async () => {
				await render(ComboboxTree, popupTree({ defaultValue: ["banana"] }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				await userEvent.type(input, "banana");
				const bananaItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);

				await userEvent.click(bananaItem);

				await vi.waitFor(() => {
					expect(input).toHaveValue("");
				});
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("aria-selected", "false");
				});
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(page.getByTestId("active-index").element()).toHaveTextContent("null");
				expect(
					page
						.getByRole("option")
						.elements()
						.some((item) => item.hasAttribute("data-highlighted")),
				).toBe(false);
			});

			it("clears a closing query and restores the first selected item on reopen", async () => {
				const onItemHighlighted = vi.fn();
				await render(ComboboxTree, popupTree({ onItemHighlighted }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				await userEvent.type(input, "cherry");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "banana" }).query()).toBe(null);
				});

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				onItemHighlighted.mockClear();
				await userEvent.click(page.getByTestId("trigger").element());

				const reopenedInput = await vi.waitFor(() => page.getByTestId("input").element());
				const appleItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "apple" }).element(),
				);
				expect(reopenedInput).toHaveValue("");
				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(reopenedInput).toHaveAttribute("aria-activedescendant", appleItem.id);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("0");
				});
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"apple",
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
			});

			it("scrolls the first selected item into view when clearing (input inside popup)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
				onTestFinished(() => scrollIntoView.mockRestore());
				const items = Array.from({ length: 100 }, (_, index) => `item ${index}`);
				await render(ComboboxTree, popupTree({ items, defaultValue: ["item 90", "item 80"] }));

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				await userEvent.type(input, "item 0");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "item 80" }).query()).toBe(null);
				});

				scrollIntoView.mockClear();
				await userEvent.clear(input);

				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "item 80" }).element(),
				);
				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("80");
				});
				await vi.waitFor(() => {
					expect(scrollIntoView.mock.contexts).toEqual([selectedItem]);
				});
				expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
			});

			it("restores the highlight when clearing with the input outside the popup", async () => {
				await render(ComboboxTree, {
					items: fruits,
					keyed: true,
					rootProps: { multiple: true, defaultValue: ["apple", "banana"] },
				});

				const input = page.getByTestId("input").element();
				await userEvent.click(input);
				await userEvent.type(input, "banana");
				await vi.waitFor(() =>
					expect(page.getByRole("option", { name: "apple" }).query()).toBe(null),
				);

				// Opening already highlights the first selected item in this layout, so clearing
				// the query returns to the same anchor.
				await userEvent.clear(input);
				const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
				await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));
				expect(input).toHaveAttribute("aria-activedescendant", apple.id);
			});
		});
	});
});
