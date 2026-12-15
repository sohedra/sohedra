// Combobox.Item (selection): opens with an empty input and highlights the first selected item
// (input inside popup); anchors the highlight to the first selected item with individually
// rendered items; moves the anchor when the anchor item value changes; moves the anchor to the…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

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
		});
	});
});
