// Combobox.Chips: does not set role=; sets role=; focuses the input when clicking anywhere in the
// Chips area; lets onMouseDown prevent the built-in focus and open behavior; lets nested chip
// onMouseDown prevent the built-in focus and open behavior; lets nested chip onContextMenu call…

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxPressTargets from "./fixtures/combobox-press-targets.svelte";
import ComboboxStaticChips from "./fixtures/combobox-static-chips.svelte";
import ComboboxWrittenChips from "./fixtures/combobox-written-chips.svelte";

const fruits = ["apple", "banana"];

describe("Combobox.Chips", () => {
	it('does not set role="toolbar" when there are no chips', async () => {
		await render(ComboboxWrittenChips, { input: "none" });

		const chips = page.getByTestId("chips").element();
		expect(chips).not.toHaveAttribute("role");
	});

	it('sets role="toolbar" when there is at least one chip', async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			input: "none",
			rootProps: { defaultValue: ["apple"] },
		});

		const chips = page.getByTestId("chips").element();
		expect(chips).toHaveAttribute("role", "toolbar");
	});

	it("focuses the input when clicking anywhere in the Chips area", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			rootProps: { defaultValue: ["apple"] },
		});

		const chips = page.getByTestId("chips").element();
		const chip = page.getByTestId("chip-apple").element();
		const input = page.getByTestId("input").element();

		expect(document.activeElement).not.toBe(input);

		dispatch(chips, "mousedown");
		expect(input).toHaveFocus();

		// Blur and click on a chip: input should still receive focus.
		input.blur();
		expect(document.activeElement).not.toBe(input);
		dispatch(chip, "mousedown");
		expect(input).toHaveFocus();
	});

	it("lets onMouseDown prevent the built-in focus and open behavior", async () => {
		const handleMouseDown = vi.fn();

		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			popupItems: fruits,
			rootProps: { items: fruits, defaultValue: ["apple"] },
			chipsProps: {
				onmousedown(event: SohedraEvent<MouseEvent>) {
					handleMouseDown(event);
					event.preventSohedraHandler();
				},
			},
		});

		const chips = page.getByTestId("chips").element();
		const input = page.getByTestId("input").element();

		dispatch(chips, "mousedown");

		expect(handleMouseDown).toHaveBeenCalledTimes(1);
		expect(input).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("lets nested chip onMouseDown prevent the built-in focus and open behavior", async () => {
		const handleMouseDown = vi.fn();

		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			popupItems: fruits,
			rootProps: { items: fruits, defaultValue: ["apple"] },
			chipProps: {
				onmousedown(event: SohedraEvent<MouseEvent>) {
					handleMouseDown(event);
					event.preventSohedraHandler();
				},
			},
		});

		dispatch(page.getByTestId("chip-apple").element(), "mousedown");

		expect(handleMouseDown).toHaveBeenCalledTimes(1);
		expect(page.getByTestId("input").element()).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("lets nested chip onContextMenu call preventSohedraHandler", async () => {
		const handleContextMenu = vi.fn();

		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			rootProps: { items: fruits, defaultValue: ["apple"] },
			chipProps: {
				oncontextmenu(event: SohedraEvent<MouseEvent>) {
					handleContextMenu(event);
					event.preventSohedraHandler();
				},
			},
		});

		expect(() => dispatch(page.getByTestId("chip-apple").element(), "contextmenu")).not.toThrow();
		expect(handleContextMenu).toHaveBeenCalledTimes(1);
	});

	it("does not treat chip remove presses as chips-area presses", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			withRemove: true,
			popupItems: fruits,
			rootProps: { items: fruits, defaultValue: ["apple"] },
		});

		dispatch(page.getByTestId("remove-apple").element(), "mousedown");
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("does not focus or open when disabled by Field.Root", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			popupItems: fruits,
			field: { disabled: true },
			rootProps: { items: fruits, defaultValue: ["apple"] },
		});

		dispatch(page.getByTestId("chips").element(), "mousedown");

		expect(page.getByTestId("input").element()).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("focuses the input and opens when readOnly", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			popupItems: fruits,
			rootProps: { items: fruits, readOnly: true, defaultValue: ["apple"] },
		});

		dispatch(page.getByTestId("chips").element(), "mousedown");

		expect(page.getByTestId("input").element()).toHaveFocus();
		expect(page.getByRole("listbox").query()).not.toBe(null);
	});

	it("opens and focuses an input rendered inside the popup when the chips area is pressed", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			input: "popup",
			withTrigger: true,
			popupItems: fruits,
			keyed: true,
			rootProps: { items: fruits, defaultValue: ["apple"] },
		});

		await userEvent.click(page.getByTestId("chips").element());

		expect(await vi.waitFor(() => page.getByRole("dialog").element())).not.toBe(null);
		await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveFocus());
	});

	it("clears the highlighted chip when the popup opens", async () => {
		await render(ComboboxWrittenChips, {
			chips: ["apple"],
			popupItems: ["banana"],
			rootProps: { defaultValue: ["apple"] },
		});

		const input = page.getByTestId("input").element() as HTMLInputElement;
		input.focus();
		input.setSelectionRange(0, 0);
		await userEvent.keyboard("{ArrowLeft}");
		expect(page.getByTestId("chip-apple").element()).toHaveFocus();

		await userEvent.keyboard("{ArrowDown}");
		expect(page.getByRole("listbox").element()).not.toBe(null);

		input.focus();
		input.setSelectionRange(0, 0);
		await userEvent.keyboard("{ArrowLeft}");
		expect(page.getByTestId("chip-apple").element()).toHaveFocus();
	});

	// Svelte's events bubble through the DOM, so a portalled node never reaches the chips' handler:
	// the case guards the behavior rather than a branch.
	it("does not focus the input when pressing content in a nested portal", async () => {
		await render(ComboboxPressTargets, { container: "chips", content: "portal" });
		const input = page.getByTestId("input");
		await expect.element(input).not.toHaveFocus();

		await userEvent.click(page.getByTestId("portal"), { force: true });

		await expect.element(input).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("selection behavior", () => {
		describe("multiple", () => {
			it("should handle disabled state with chips", async () => {
				await render(ComboboxStaticChips, { rootProps: { disabled: true } });

				const chipA = page.getByTestId("chip-a").element();
				const removeA = page.getByTestId("remove-a").element();

				expect(chipA).toHaveAttribute("aria-disabled", "true");
				expect(removeA).toHaveAttribute("aria-disabled", "true");

				await userEvent.click(removeA, { force: true });
				expect(page.getByTestId("chip-a").element()).not.toBe(null);
			});

			it("should handle readOnly state with chips", async () => {
				await render(ComboboxStaticChips, { rootProps: { readOnly: true } });

				const chipA = page.getByTestId("chip-a").element();
				const removeA = page.getByTestId("remove-a").element();

				expect(chipA).toHaveAttribute("aria-readonly", "true");

				await userEvent.click(removeA, { force: true });
				expect(page.getByTestId("chip-a").element()).not.toBe(null);
			});
		});
	});
});
