// Combobox.Root (highlight): highlights a candidate arriving after typing with; waits for a
// controlled popup to open; discards the request when a rejected typed open is followed by a
// controlled open; keeps a hovered item highlighted when individually rendered items arrive…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxAutocompleteTree from "./fixtures/combobox-autocomplete-tree.svelte";
import ComboboxQueryFiltered from "./fixtures/combobox-query-filtered.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

interface AsyncProps extends Record<string, unknown> {
	items?: string[];
	dataProp?: "items" | "filteredItems";
}

/** The `AsyncCombobox`: auto-highlighting, unfiltered, with a Trigger and an Empty. */
function asyncTree({ items = [], dataProp = "items", ...props }: AsyncProps) {
	return {
		items: dataProp === "items" ? items : undefined,
		rootProps: {
			...(dataProp === "items" ? {} : { filteredItems: items }),
			autoHighlight: true,
			filter: null,
			...props,
		},
		withTrigger: true,
		withEmpty: true,
		emptyText: "No matches",
	};
}

function rejectTypedOpen(nextOpen: boolean, details: ComboboxRootChangeEventDetails) {
	if (nextOpen && details.reason === REASONS.inputChange) {
		details.cancel();
	}
}

const insidePopup = {
	inputInside: true,
	withTrigger: true,
	popupProps: { "aria-label": "Select item" },
	inputProps: { "aria-label": "Search" },
};

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	/** Renders `AsyncCombobox`; `update` merges props into the rendered ones (the `setProps`). */
	async function renderAsync(initial: AsyncProps) {
		let current = initial;
		const result = await render(ComboboxTree, asyncTree(current));
		return {
			...result,
			update: (next: AsyncProps) => {
				current = { ...current, ...next };
				return result.rerender(asyncTree(current));
			},
		};
	}

	describe("prop: autoHighlight", () => {
		describe("asynchronous items", () => {
			it.each(["items", "filteredItems"] as const)(
				"highlights a candidate arriving after typing with %s",
				async (dataProp) => {
					const onItemHighlighted = vi.fn();
					const onValueChange = vi.fn();
					const { update } = await renderAsync({
						dataProp,
						onItemHighlighted,
						onValueChange,
					});
					const input = page.getByRole("combobox").element();
					await userEvent.type(input, "32");
					onItemHighlighted.mockClear();
					await update({ items: ["32", "320"] });

					const option = page.getByRole("option", { name: "32" }).element();
					expect(option).toHaveAttribute("data-highlighted");
					expect(input).toHaveAttribute("aria-activedescendant", option.id);
					expect(onItemHighlighted).toHaveBeenCalledExactlyOnceWith(
						"32",
						expect.objectContaining({ index: 0, reason: "none" }),
					);

					await userEvent.keyboard("{Enter}");
					expect(onValueChange).toHaveBeenCalledExactlyOnceWith("32", expect.anything());
				},
			);

			it("waits for a controlled popup to open", async () => {
				const { update } = await renderAsync({ items: ["32"], open: false });
				await userEvent.type(page.getByRole("combobox").element(), "32");
				await update({ open: true });
				expect(page.getByRole("option").element()).toHaveAttribute("data-highlighted");
			});

			it("discards the request when a rejected typed open is followed by a controlled open", async () => {
				const { update } = await renderAsync({
					items: ["32"],
					open: false,
					onOpenChange: rejectTypedOpen,
				});
				await userEvent.type(page.getByRole("combobox").element(), "32");
				await update({ open: true });
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
			});

			it("keeps a hovered item highlighted when individually rendered items arrive", async () => {
				const results = (items: string[]) =>
					items.map((item) => ({ value: item, text: item, key: item }));
				const view = await render(ComboboxTree, {
					rendered: results([]),
					rootProps: { autoHighlight: true },
				});
				await userEvent.type(page.getByRole("combobox").element(), "a");
				await view.rerender({ rendered: results(["a1", "a2", "a3"]) });

				const option = page.getByRole("option", { name: "a3" }).element();
				await userEvent.hover(option);
				dispatch(option, "mousemove", { movementX: 1, movementY: 1 });
				expect(option).toHaveAttribute("data-highlighted");
			});

			it("highlights the first result when typing filters out individually rendered items", async () => {
				await render(ComboboxQueryFiltered, {
					items: ["apple", "banana", "blackberry", "blueberry"],
					match: (fruit: string, query: string) => fruit.includes(query),
					rootProps: { autoHighlight: true },
				});
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "b");
				await userEvent.keyboard("{ArrowDown}");
				expect(page.getByRole("option", { name: "blackberry" }).element()).toHaveAttribute(
					"data-highlighted",
				);

				await userEvent.type(input, "l");
				const option = page.getByRole("option", { name: "blackberry" }).element();
				expect(option).toHaveAttribute("data-highlighted");
				expect(input).toHaveAttribute("aria-activedescendant", option.id);
			});

			it("discards the request when an ignored typed open is followed by another open", async () => {
				const onOpenChange = vi.fn();
				const { update } = await renderAsync({
					items: ["32"],
					open: false,
					onOpenChange,
				});
				await userEvent.type(page.getByRole("combobox").element(), "32");
				await userEvent.click(page.getByTestId("trigger").element());
				// A trigger press opens on the frame after `mousedown`, which `user.click` can beat.
				await vi.waitFor(() => {
					expect(onOpenChange).toHaveBeenLastCalledWith(
						true,
						expect.objectContaining({ reason: REASONS.triggerPress }),
					);
				});
				await update({ open: true });
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
			});

			it.each(["Trigger", "ArrowDown"] as const)(
				"discards the request when a rejected typed open is followed by opening with %s",
				async (method) => {
					await renderAsync({
						items: ["32", "320"],
						onOpenChange: rejectTypedOpen,
					});
					const input = page.getByRole("combobox").element();
					input.focus();
					await settle();
					await userEvent.keyboard("32");
					expect(page.getByRole("listbox").query()).toBe(null);

					if (method === "Trigger") {
						await userEvent.click(page.getByTestId("trigger").element());
					} else {
						await userEvent.keyboard("{ArrowDown}");
					}

					// A trigger press opens on the frame after `mousedown`, which `user.click` can beat.
					const option = await vi.waitFor(() => page.getByRole("option", { name: "32" }).element());
					expect(option).not.toHaveAttribute("data-highlighted");
					expect(input).not.toHaveAttribute("aria-activedescendant");
				},
			);

			it("discards the request when the controlled input is cleared", async () => {
				const onValueChange = vi.fn();
				const app = createOwner({ clear: false, inputValue: "" });
				const owner = createOwner({
					autoHighlight: true,
					filter: null,
					get inputValue() {
						return app.clear ? "" : app.inputValue;
					},
					onInputValueChange: (next: string) => {
						app.inputValue = next;
					},
					onValueChange,
				});
				const view = await render(ComboboxTree, {
					...asyncTree({}),
					rootProps: owner,
				});
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				app.clear = true;
				await settle();
				await view.rerender({ items: ["32"] });
				expect(input).toHaveValue("");
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
				await userEvent.keyboard("{Enter}");
				expect(onValueChange).not.toHaveBeenCalled();
			});

			it("discards the request when a controlled close is interrupted", async () => {
				const { update } = await renderAsync({ open: true });
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				const animation = page
					.getByTestId("popup")
					.element()
					.animate({ opacity: [1, 0] }, { duration: 10000 });

				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				try {
					await update({ open: false, items: ["32"] });
					await update({ open: true, items: ["32"] });
					expect(input).toHaveValue("32");
					expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
				} finally {
					globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
					animation.cancel();
				}
			});

			it("does not reset keyboard navigation when candidates change", async () => {
				const { update } = await renderAsync({});
				await userEvent.type(page.getByRole("combobox").element(), "32");
				await update({ items: ["32", "320"] });
				await userEvent.keyboard("{ArrowDown}");
				expect(page.getByRole("option", { name: "320" }).element()).toHaveAttribute(
					"data-highlighted",
				);
				await update({ items: ["321", "320"] });
				expect(page.getByRole("option", { name: "320" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			it("discards the request when autoHighlight is disabled", async () => {
				const { update } = await renderAsync({});
				await userEvent.type(page.getByRole("combobox").element(), "32");
				await update({ autoHighlight: false });
				await update({ autoHighlight: true, items: ["32"] });
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
			});
		});
	});

	describe("coverage edge cases", () => {
		it("does not seed an initial highlight for an unmatched inline value", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				bareList: true,
				withProbe: true,
				rootProps: { inline: true, open: true, defaultValue: "missing" },
			});

			expect(page.getByTestId("selected-index").element()).toHaveTextContent("null");
		});

		it("seeds the initial highlight for a matched inline value", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				bareList: true,
				withProbe: true,
				rootProps: { inline: true, open: true, defaultValue: "apple" },
			});

			expect(page.getByTestId("selected-index").element()).toHaveTextContent("0");
		});

		it("restores the first highlight after an always-highlighted query becomes empty", async () => {
			await render(ComboboxAutocompleteTree, {
				items: ["apple"],
				bareList: true,
				rootProps: { defaultOpen: true, autoHighlight: "always" },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.type(input, "z");
			expect(page.getByRole("option").query()).toBe(null);

			await userEvent.clear(input);

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
		});
	});

	describe("prop: onItemHighlighted", () => {
		it("fires on keyboard navigation", async () => {
			const onItemHighlighted = vi.fn();

			await render(ComboboxTree, {
				items: ["a", "b", "c"],
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [value, eventDetails] = onItemHighlighted.mock.lastCall ?? [];
			expect(value).toBe("a");
			expect(eventDetails.reason).toBe("keyboard");
			expect(eventDetails.index).toBe(0);
			expect(eventDetails.event).toBeInstanceOf(KeyboardEvent);
			expect(eventDetails.event.key).toBe("ArrowDown");
		});

		it("passes native mouse and pointer events for pointer highlights", async () => {
			const onItemHighlighted = vi.fn();

			await render(ComboboxTree, {
				items: ["a", "b", "c"],
				rootProps: { onItemHighlighted },
			});

			await userEvent.click(page.getByTestId("input").element());
			const option = await vi.waitFor(() => page.getByRole("option", { name: "b" }).element());
			// With movement: WebKit's list navigation ignores a still pointer (fixtures/hover.ts).
			const hoverEvent = new MouseEvent("mousemove", { bubbles: true, movementX: 1, movementY: 1 });
			dispatch(option, hoverEvent);

			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith("b", expect.anything());
			});
			const eventDetails = onItemHighlighted.mock.lastCall?.[1];
			expect(eventDetails.reason).toBe("pointer");
			expect(eventDetails.event).toBeInstanceOf(MouseEvent);
			expect(eventDetails.event).toBe(hoverEvent);
			expect(eventDetails.event).not.toBeInstanceOf(PointerEvent);

			// React derives `onPointerLeave` from a `pointerout` leaving the element; Svelte's
			// `onpointerleave` listens for the native `pointerleave`.
			const leaveEvent = new PointerEvent("pointerleave", { pointerType: "mouse" });
			dispatch(option, leaveEvent);
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(
					undefined,
					expect.objectContaining({ reason: "pointer", event: leaveEvent }),
				);
			});
			expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
		});

		/** The `HighlightCombobox`. */
		function renderHighlightCombobox(onItemHighlighted: (...args: unknown[]) => void) {
			return render(ComboboxTree, {
				items: ["apple", "apricot", "banana"],
				withClear: true,
				clearProps: { keepMounted: true },
				rootProps: { onItemHighlighted },
			});
		}

		async function highlightFirstWithKeyboard(onItemHighlighted: ReturnType<typeof vi.fn>) {
			await userEvent.click(page.getByTestId("input").element());
			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith("apple", expect.anything());
			});
		}

		it("reports a pointer highlight after keyboard navigation", async () => {
			const onItemHighlighted = vi.fn();
			await renderHighlightCombobox(onItemHighlighted);
			await highlightFirstWithKeyboard(onItemHighlighted);

			dispatch(page.getByRole("option", { name: "banana" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith("banana", expect.anything());
			});
			expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe("pointer");
		});

		it("reports no keyboard reason when typing clears the highlight", async () => {
			const onItemHighlighted = vi.fn();
			await renderHighlightCombobox(onItemHighlighted);
			await highlightFirstWithKeyboard(onItemHighlighted);

			await userEvent.keyboard("a");
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything());
			});
			expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe("none");
		});

		it("reports no keyboard reason when the clear button clears the highlight", async () => {
			const onItemHighlighted = vi.fn();
			await renderHighlightCombobox(onItemHighlighted);
			await highlightFirstWithKeyboard(onItemHighlighted);

			dispatch(page.getByTestId("clear").element(), "click");
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything());
			});
			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(details.reason).toBe("none");
			expect(details.event.type).toBe("click");
		});
	});

	describe("highlight restoration when clearing the query", () => {
		it("returns the highlight to the selected item when the input is cleared", async () => {
			await render(ComboboxTree, {
				...insidePopup,
				items: fruits,
				rootProps: { defaultValue: "cherry" },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			const input = page.getByRole("combobox", { name: "Search" }).element() as HTMLInputElement;

			await userEvent.type(input, "ap");
			await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());

			await userEvent.clear(input);
			await vi.waitFor(() => page.getByRole("option", { name: "cherry" }).element());

			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
			const activeId = input.getAttribute("aria-activedescendant");
			expect(document.getElementById(activeId!)?.textContent).toBe("cherry");
		});

		it("returns the highlight to the selected item without the items prop", async () => {
			await render(ComboboxTree, {
				...insidePopup,
				rendered: fruits.map((value) => ({ value, text: value })),
				rootProps: { defaultValue: "cherry" },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			const input = page.getByRole("combobox", { name: "Search" }).element() as HTMLInputElement;

			await userEvent.type(input, "ap");
			await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());

			await userEvent.clear(input);
			await vi.waitFor(() => page.getByRole("option", { name: "cherry" }).element());

			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
			const activeId = input.getAttribute("aria-activedescendant");
			expect(document.getElementById(activeId!)?.textContent).toBe("cherry");
		});

		it("restores an array-valued single selection when the query is cleared", async () => {
			// An Array subclass, so the shim's `$state` props don't proxy the pairs and the default
			// value stays the same array as its item.
			class Pair extends Array<number> {}
			const items = [Pair.of(1, 2), Pair.of(3, 4), Pair.of(5, 6)];
			const label = (item: unknown) => (item as number[]).join("-");

			await render(ComboboxTree, {
				...insidePopup,
				items,
				label,
				rootProps: { defaultValue: items[1], itemToStringLabel: label },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			const input = page.getByRole("combobox", { name: "Search" }).element() as HTMLInputElement;

			// The array is a single-select value, not a list of selected values.
			const selected = page.getByRole("option", { name: "3-4" }).element();
			await vi.waitFor(() => expect(selected).toHaveAttribute("data-highlighted"));

			await userEvent.type(input, "1");
			await vi.waitFor(() => page.getByRole("option", { name: "1-2" }).element());

			await userEvent.clear(input);
			const restored = await vi.waitFor(() => page.getByRole("option", { name: "3-4" }).element());
			await vi.waitFor(() => expect(restored).toHaveAttribute("data-highlighted"));
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", restored.id));
		});

		it("does not highlight anything when there is no selected item", async () => {
			await render(ComboboxTree, { items: fruits });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.type(input, "ap");
			await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());

			await userEvent.clear(input);
			await vi.waitFor(() => page.getByRole("option", { name: "cherry" }).element());

			expect(input).not.toHaveAttribute("aria-activedescendant");
		});
	});

	it.each([
		{ name: "statically rendered", withFilteredItems: false },
		{ name: "filteredItems", withFilteredItems: true },
	])(
		"highlights a newly registered $name option for a controlled selection",
		async ({ withFilteredItems }) => {
			const onValueChange = vi.fn();
			const props = (value: string, labels: string[]) => ({
				rendered: labels.map((label) => ({ value: label, text: label, key: label })),
				withPortal: false,
				bareList: true,
				rootProps: {
					open: true,
					value,
					onValueChange,
					inputValue: "",
					filteredItems: withFilteredItems ? labels : undefined,
				},
			});
			const view = await render(ComboboxTree, props("A", ["A", "B"]));
			const input = page.getByRole("combobox");
			await userEvent.click(input);
			await expect
				.element(page.getByRole("option", { name: "A" }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{ArrowDown}");
			await expect
				.element(page.getByRole("option", { name: "B" }))
				.toHaveAttribute("data-highlighted");

			await view.rerender(props("C", ["A", "B"]));
			await view.rerender(props("C", ["A", "B", "C"]));

			const selected = page.getByRole("option", { name: "C" });
			await expect.element(selected).toHaveAttribute("aria-selected", "true");
			await expect.element(selected).toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Enter}");
			expect(onValueChange.mock.lastCall?.[0]).toBe("C");
		},
	);
});
