// Combobox.Item (highlight): highlights and scrolls the selected item into view on first open (no
// items prop); restores the highlight and scroll to the selected item when the query is cleared;
// restores the selected direct item after its registration index changes; does not navigate kept-…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAbsentSelected from "./fixtures/combobox-absent-selected.svelte";
import ComboboxExternalValue from "./fixtures/combobox-external-value.svelte";
import ComboboxQueryItems from "./fixtures/combobox-query-items.svelte";
import ComboboxRecreatedValue from "./fixtures/combobox-recreated-value.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";
import ComboboxVirtualWindow from "./fixtures/combobox-virtual-window.svelte";

const fruits = ["apple", "banana", "cherry"];

const direct = fruits.map((value) => ({ value, text: value }));

const insidePopup = { inputInside: true, withTrigger: true, withValue: true };

function spyScrollIntoView(onTestFinished: (fn: () => void) => void) {
	const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
	onTestFinished(() => scrollIntoView.mockRestore());
	return scrollIntoView;
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("selection behavior", () => {
		describe("single", () => {
			it("highlights and scrolls the selected item into view on first open (no items prop)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				await render(ComboboxTree, {
					rendered: direct,
					rootProps: { defaultValue: "banana" },
				});

				const input = page.getByTestId("input").element();
				await userEvent.click(input);

				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", selectedItem.id);
				});
				await vi.waitFor(() => {
					expect(scrollIntoView.mock.contexts).toEqual([selectedItem]);
				});
				expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
			});

			it("restores the highlight and scroll to the selected item when the query is cleared", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				await render(ComboboxTree, {
					...insidePopup,
					items: fruits,
					rootProps: { defaultValue: "banana" },
				});

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				// Move the highlight away from the selected item by filtering.
				await userEvent.type(input, "cherry");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "banana" }).query()).toBe(null);
				});

				scrollIntoView.mockClear();

				// Clearing the query should restore the highlight to the selected item.
				await userEvent.clear(input);

				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", selectedItem.id);
				});
				await vi.waitFor(() => {
					expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
				});
			});

			it("restores the selected direct item after its registration index changes", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = vi
					.spyOn(HTMLElement.prototype, "scrollIntoView")
					.mockImplementation(() => {});
				onTestFinished(() => scrollIntoView.mockRestore());

				const onItemHighlighted = vi.fn();

				await render(ComboboxQueryItems, { onItemHighlighted });
				const input = page.getByTestId("input").element();

				await userEvent.type(input, "c");
				const cherry = await vi.waitFor(() =>
					page.getByRole("option", { name: "cherry" }).element(),
				);
				dispatch(cherry, "mousemove", { movementX: 1, movementY: 1 });
				await vi.waitFor(() => expect(cherry).toHaveAttribute("data-highlighted"));
				await new Promise(requestAnimationFrame);
				await settle();

				scrollIntoView.mockClear();
				onItemHighlighted.mockClear();
				await userEvent.clear(input);

				const banana = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => expect(banana).toHaveAttribute("data-highlighted"));
				await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", banana.id));
				// Interim registrations may scroll transiently before paint; the final scroll
				// must land on the restored selected item.
				await vi.waitFor(() => expect(scrollIntoView.mock.contexts.at(-1)).toBe(banana));
				expect(scrollIntoView.mock.lastCall).toEqual([{ block: "nearest", inline: "nearest" }]);
				expect(onItemHighlighted.mock.lastCall?.[0]).toBe("banana");

				// The restore must never report an item at an index it does not occupy: the
				// re-mounted items publish their real indices a commit later, so reading the
				// registry too early pairs the selected item with a stale index.
				const positions: Record<string, number> = { apple: 0, banana: 1, cherry: 2 };
				const inconsistent = onItemHighlighted.mock.calls
					.filter(([item]) => item != null)
					.filter(([item, details]) => positions[item] !== details.index)
					.map(([item, details]) => `${item}@${details.index}`);
				expect(inconsistent).toEqual([]);
			});

			it("does not navigate kept-mounted items while controlled closed", async () => {
				await render(ComboboxTree, {
					items: ["apple", "banana"],
					withProbe: true,
					rootProps: { open: false, autoHighlight: true },
					portalProps: { keepMounted: true },
				});

				await userEvent.type(page.getByTestId("input").element(), "banana");

				expect(page.getByTestId("active-index").element()).toHaveTextContent("null");
				expect(page.getByTestId("input").element()).not.toHaveAttribute("aria-activedescendant");
			});

			it("restores the selected item with the input outside the popup", async () => {
				await render(ComboboxTree, {
					items: fruits,
					rootProps: { value: "banana", defaultOpen: true },
				});

				const input = page.getByTestId("input").element();
				await userEvent.type(input, "cherry");
				await vi.waitFor(() =>
					expect(page.getByRole("option", { name: "banana" }).query()).toBe(null),
				);

				await userEvent.clear(input);

				const banana = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => expect(banana).toHaveAttribute("data-highlighted"));
				expect(input).toHaveAttribute("aria-activedescendant", banana.id);
			});

			it("scrolls to programmatic highlights after the filtered list changes", async () => {
				const items = Array.from(
					{ length: 200 },
					(_, index) => `item-${String(index).padStart(3, "0")}`,
				);
				await render(ComboboxTree, {
					...insidePopup,
					items,
					rootProps: { defaultValue: "item-180", autoHighlight: true },
					listProps: { style: "max-height: 100px; overflow: auto" },
				});

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());
				const list = page.getByTestId("list").element();
				list.scrollTop = list.scrollHeight;

				await userEvent.type(input, "9");

				const firstMatch = await vi.waitFor(() =>
					page.getByRole("option", { name: "item-009" }).element(),
				);
				await vi.waitFor(() => {
					expect(firstMatch).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(list.scrollTop).toBe(0);
				});

				list.scrollTop = list.scrollHeight;
				await userEvent.clear(input);

				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "item-180" }).element(),
				);
				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					const listRect = list.getBoundingClientRect();
					const selectedRect = selectedItem.getBoundingClientRect();
					expect(selectedRect.top >= listRect.top && selectedRect.bottom <= listRect.bottom).toBe(
						true,
					);
				});
			});

			it("restores the selected item instead of the first item when clearing with autoHighlight", async () => {
				await render(ComboboxTree, {
					...insidePopup,
					items: fruits,
					rootProps: { defaultValue: "banana", autoHighlight: true },
				});

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				// With autoHighlight, filtering strongly highlights the first match.
				await userEvent.type(input, "a");
				const appleItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "apple" }).element(),
				);
				await vi.waitFor(() => {
					expect(appleItem).toHaveAttribute("data-highlighted");
				});

				// Clearing should return the highlight to the selected item, not the first item.
				await userEvent.clear(input);

				const bananaItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(bananaItem).toHaveAttribute("data-highlighted");
				});
				expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("emits onItemHighlighted for the selected item when the query is cleared", async () => {
				const onItemHighlighted = vi.fn();

				await render(ComboboxTree, {
					...insidePopup,
					items: fruits,
					rootProps: { defaultValue: "banana", onItemHighlighted },
				});

				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "cherry");
				onItemHighlighted.mockClear();

				await userEvent.clear(input);

				// The consumer receives a programmatic (`none`) highlight for the selected item,
				// which virtualized lists rely on to scroll it into view.
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"banana",
						expect.objectContaining({ reason: REASONS.none, index: 1 }),
					);
				});
			});

			it("restores the selected item through an externally virtualized list", async () => {
				const items = Array.from(
					{ length: 100 },
					(_, index) => `item-${String(index).padStart(3, "0")}`,
				);
				const scrollToIndex = vi.fn();

				await render(ComboboxVirtualWindow, { items, scrollToIndex });
				await userEvent.click(page.getByTestId("trigger").element());
				const input = await vi.waitFor(() => page.getByTestId("input").element());

				await userEvent.type(input, "item-000");
				await vi.waitFor(() => page.getByRole("option", { name: "item-000" }).element());
				scrollToIndex.mockClear();

				await userEvent.clear(input);

				await vi.waitFor(() => {
					expect(scrollToIndex).toHaveBeenCalledWith(80);
				});
				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "item-080" }).element(),
				);
				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", selectedItem.id);
				});
			});

			it("consumes a query-clear restore when the selected item is absent", async () => {
				const onItemHighlighted = vi.fn();

				await render(ComboboxAbsentSelected, { onItemHighlighted });
				const input = page.getByTestId("input").element();
				await userEvent.type(input, "a");
				await vi.waitFor(() => {
					expect(page.getByTestId("active-index").element()).toHaveTextContent("0");
				});

				dispatch(page.getByRole("button", { name: "Remove selected item" }).element(), "click");
				onItemHighlighted.mockClear();
				await userEvent.clear(input);
				await vi.waitFor(() => {
					expect(page.getByRole("option").elements()).toHaveLength(2);
				});
				expect(page.getByTestId("active-index").element()).toHaveTextContent("null");
				expect(onItemHighlighted.mock.calls.some(([item]) => item === "banana")).toBe(false);
			});

			it("clears selectedIndex when the value is cleared externally while closed (no items prop)", async () => {
				await render(ComboboxExternalValue, {
					nextValue: null,
					buttonTestId: "external-clear",
				});

				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("1");
				});

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				await userEvent.click(page.getByTestId("external-clear").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("null");
				});

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			it("clears selectedIndex when the value is set to an unmatched value while closed (no items prop)", async () => {
				await render(ComboboxExternalValue, {
					nextValue: "dragonfruit",
					buttonTestId: "external-set",
				});

				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("1");
				});

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				await userEvent.click(page.getByTestId("external-set").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("null");
				});

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			it("registers selectedIndex before opening with a keepMounted portal (no items prop)", async () => {
				await render(ComboboxTree, {
					rendered: direct,
					withProbe: true,
					rootProps: { defaultValue: "banana" },
					portalProps: { keepMounted: true },
				});

				// The portal mounts its children in a second commit, so the index is
				// asserted by the mounted item itself while still closed.
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("1");
				});
			});

			it("does not highlight the previous item after the value changes while open (no items prop)", async () => {
				const onItemHighlighted = vi.fn();

				await render(ComboboxExternalValue, {
					nextValue: "cherry",
					buttonTestId: "external-set",
					onItemHighlighted,
				});

				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("1");
				});

				// Change the value externally while the popup is open. `fireEvent` avoids the
				// outside-press dismiss a real pointer interaction would trigger.
				dispatch(page.getByTestId("external-set").element(), "click");
				await settle();
				expect(page.getByRole("listbox").element()).not.toBe(null);

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});
				// Closing reconciles the index to the new selection (cherry).
				expect(page.getByTestId("selected-index").element().textContent).toBe("2");

				onItemHighlighted.mockClear();
				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "cherry" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(
					onItemHighlighted.mock.calls.some(([highlightedValue]) => highlightedValue === "banana"),
				).toBe(false);
			});

			it("re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop)", async () => {
				const onItemHighlighted = vi.fn();

				await render(ComboboxRecreatedValue, { onItemHighlighted });
				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "banana" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				// Rerender while closed so the value object is recreated with the same id.
				dispatch(page.getByTestId("force").element(), "click");
				await settle();

				onItemHighlighted.mockClear();
				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await settle();

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "banana" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});
				expect(
					onItemHighlighted.mock.calls.some(([v]) => v && v.id !== undefined && v.id !== 2),
				).toBe(false);
			});
		});
	});
});
