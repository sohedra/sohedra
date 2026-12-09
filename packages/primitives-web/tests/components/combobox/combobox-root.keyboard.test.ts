// Combobox.Root (keyboard): should navigate between combobox and composite items; does not render
// aria-orientation on the listbox role; sets grid roles when grid is enabled and rows are used;
// arrow keys navigate across rows and columns in grid mode; does not re-report the highlight on…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import ComboboxCompositeCombobox from "./fixtures/combobox-composite-combobox.svelte";
import ComboboxGridRows from "./fixtures/combobox-grid-rows.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const twoByThree = [
	["1", "2", "3"],
	["4", "5", "6"],
];

const uneven = [
	["1", "2", "3"],
	["4", "5"],
	["6", "7", "8", "9", "10"],
];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("within Composite", () => {
		it("should navigate between combobox and composite items", async () => {
			await render(ComboboxCompositeCombobox, {});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);

			await userEvent.keyboard("{ArrowLeft}");
			const button2 = page.getByRole("button", { name: "Item 2" }).element();
			expect(button2).toHaveFocus();

			await userEvent.keyboard("{ArrowRight}");
			expect(input).toHaveFocus();
		});
	});

	it("does not render aria-orientation on the listbox role", async () => {
		await render(ComboboxTree, {
			bareList: true,
			rendered: [{ value: "1", text: "1" }],
			rootProps: { defaultOpen: true },
		});

		// `listbox` is implicitly vertical.
		expect(page.getByRole("listbox").element()).not.toHaveAttribute("aria-orientation");
	});

	describe("prop: grid", () => {
		it("sets grid roles when grid is enabled and rows are used", async () => {
			await render(ComboboxGridRows, { rows: twoByThree });

			const grid = page.getByRole("grid").element();
			expect(grid).not.toBe(null);
			const cells = page.getByRole("gridcell").elements();
			expect(cells).toHaveLength(6);
		});

		it("arrow keys navigate across rows and columns in grid mode", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: twoByThree,
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("3"));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("6"));

			await userEvent.keyboard("{ArrowLeft}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("5"));

			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));
		});

		it("does not re-report the highlight on keys the grid does not handle", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: [
					["1", "2"],
					["3", "4"],
				],
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));
			onItemHighlighted.mockClear();

			// A modifier alone is not navigation; the grid navigator returns the unchanged index.
			await userEvent.keyboard("{Shift}");
			await settle();
			expect(onItemHighlighted).not.toHaveBeenCalled();

			// A horizontal move is handled by the main-orientation path, once.
			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));
			expect(onItemHighlighted).toHaveBeenCalledTimes(1);
		});

		it("moves the input caret on ArrowLeft when no item is highlighted in grid mode", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: [["1", "2"]],
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.type(input, "abc");

			expect(input.value).toBe("abc");
			expect(input.selectionStart).toBe(3);

			await userEvent.keyboard("{ArrowLeft}");

			expect(input.selectionStart).toBe(2);
			expect(input.selectionEnd).toBe(2);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		it("moves the input caret on ArrowRight when no item is highlighted in grid mode", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: [["1", "2"]],
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.type(input, "abc");
			input.setSelectionRange(1, 1);

			expect(input.selectionStart).toBe(1);

			await userEvent.keyboard("{ArrowRight}");

			expect(input.selectionStart).toBe(2);
			expect(input.selectionEnd).toBe(2);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		it("keeps grid navigation when autoHighlight surfaces an item before typing arrow keys", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: [["1", "2"]],
				rootProps: { autoHighlight: true, onItemHighlighted },
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));
		});

		it("mirrors horizontal grid navigation in RTL mode", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: twoByThree,
				direction: "rtl",
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));

			await userEvent.keyboard("{ArrowLeft}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			await userEvent.keyboard("{ArrowLeft}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("3"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));
		});

		it("supports uneven rows navigation", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, { rows: uneven, rootProps: { onItemHighlighted } });

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("3"));

			// Down from last col (3) to shorter row should clamp to last item (5)
			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("5"));

			// Up from clamped item (5) should return to same column in previous row (2)
			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			// From 2, move down to 5 (same column), then down to 7 in the longer row
			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("5"));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("7"));

			// Left within last row goes to 6, up to first col in previous row (4)
			await userEvent.keyboard("{ArrowLeft}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("6"));

			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("4"));
		});

		it("supports uneven rows navigation within groups", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxGridRows, {
				rows: uneven,
				grouped: true,
				rootProps: { onItemHighlighted },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("grid").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("1"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("3"));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("5"));

			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("2"));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("5"));

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe("7"));
		});

		it("does not render aria-orientation on the grid role", async () => {
			await render(ComboboxGridRows, { rows: [["1", "2"]] });

			// The grid role does not support aria-orientation (axe: aria-allowed-attr).
			const grid = page.getByRole("grid").element();
			expect(grid).not.toHaveAttribute("aria-orientation");
		});

		it("renders groups with the rowgroup role", async () => {
			await render(ComboboxGridRows, { rows: [["1", "2"]], grouped: true, groupLabel: "Fruits" });

			// `grid` may only own `row`/`rowgroup` elements (axe: aria-required-children),
			// and `row` must be owned by `grid`, `rowgroup`, or `treegrid` (axe: aria-required-parent).
			expect(page.getByRole("group").query()).toBeNull();
			expect(page.getByRole("rowgroup").element()).toHaveAccessibleName("Fruits");
		});
	});

	describe("keyboard interaction", () => {
		it("selects the item highlighted by opening with ArrowUp after it moves", async () => {
			const onValueChange = vi.fn();
			const view = await render(ComboboxTree, {
				items: ["Apple", "Banana", "Cherry"],
				rootProps: { onValueChange },
			});
			(page.getByRole("combobox").element() as HTMLElement).focus();
			expect(page.getByRole("listbox").query()).toBe(null);

			await userEvent.keyboard("{ArrowUp}");
			await expect
				.element(page.getByRole("option", { name: "Cherry" }))
				.toHaveAttribute("data-highlighted");

			await view.rerender({ items: ["Cherry", "Apple", "Banana"] });
			await expect
				.element(page.getByRole("option", { name: "Cherry" }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Enter}");
			expect(onValueChange.mock.lastCall?.[0]).toBe("Cherry");
		});
	});
});
