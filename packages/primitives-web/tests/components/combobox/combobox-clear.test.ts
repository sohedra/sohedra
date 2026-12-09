// Combobox.Clear: renders in single mode when a value is selected; does not render without a value
// by default; renders and clears the typed value in no-selection mode; renders and clears chips in
// multiple mode; click clears selected value and focuses input; clears after pointer interaction…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxAutocompleteTree from "./fixtures/combobox-autocomplete-tree.svelte";
import ComboboxPopupClear from "./fixtures/combobox-popup-clear.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const A = [{ value: "a", text: "a" }];

/** The animation `<style>`, with animations enabled until the test finishes. */
function addIndicatorAnimation(onTestFinished: (fn: () => void) => void) {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	const style = document.createElement("style");
	style.textContent = `
    .animation-test-indicator {
      transition: opacity 1ms;
    }

    .animation-test-indicator[data-starting-style],
    .animation-test-indicator[data-ending-style] {
      opacity: 0;
    }
  `;
	document.head.append(style);
	onTestFinished(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		style.remove();
	});
}

describe("Combobox.Clear", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("renders in single mode when a value is selected", async () => {
		await render(ComboboxTree, {
			withPortal: false,
			withClear: true,
			rootProps: { defaultValue: "a" },
		});
		expect(page.getByTestId("clear").element()).not.toBe(null);
	});

	it("does not render without a value by default", async () => {
		await render(ComboboxTree, { withPortal: false, withClear: true });

		expect(page.getByTestId("clear").query()).toBe(null);
	});

	it("renders and clears the typed value in no-selection mode", async () => {
		await render(ComboboxAutocompleteTree, {
			defaultValue: "apple",
			withClear: true,
			withPopup: false,
		});

		const input = page.getByRole("combobox").element() as HTMLInputElement;
		expect(input.value).toBe("apple");

		await userEvent.click(page.getByTestId("clear").element());

		expect(input.value).toBe("");
		expect(input).toHaveFocus();
	});

	it("renders and clears chips in multiple mode", async () => {
		await render(ComboboxTree, {
			withPortal: false,
			withChips: true,
			withClear: true,
			rootProps: { multiple: true, defaultValue: ["apple"] },
		});

		expect(page.getByText("apple", { exact: true }).element()).not.toBe(null);

		await userEvent.click(page.getByTestId("clear").element());

		expect(page.getByText("apple", { exact: true }).query()).toBe(null);
	});

	it("click clears selected value and focuses input", async () => {
		await render(ComboboxTree, {
			rendered: A,
			withClear: true,
			rootProps: { defaultValue: "a" },
		});

		const input = page.getByRole("combobox").element();
		await userEvent.click(page.getByTestId("clear").element());

		expect(page.getByTestId("clear").query()).toBe(null);
		expect(document.activeElement).toBe(input);
	});

	it("clears after pointer interaction marks keyboard navigation inactive", async () => {
		await render(ComboboxTree, {
			withPortal: false,
			withClear: true,
			rootProps: { defaultValue: "a" },
		});

		dispatch(page.getByTestId("input").element(), "pointermove");
		await userEvent.click(page.getByTestId("clear").element());

		expect(page.getByTestId("clear").query()).toBe(null);
	});

	it("does not dismiss the popup on click (outsidePress is blocked)", async () => {
		await render(ComboboxTree, {
			rendered: [...A, { value: "b", text: "b" }],
			withClear: true,
			rootProps: { defaultOpen: true, defaultValue: "a" },
		});

		expect(page.getByRole("listbox").element()).not.toBe(null);

		await userEvent.click(page.getByTestId("clear").element());

		expect(page.getByRole("listbox").element()).not.toBe(null);
	});

	it("does not dismiss a popup input when the clear button is rendered outside it", async () => {
		await render(ComboboxTree, {
			items: ["a", "b"],
			keyed: true,
			inputInside: true,
			withTrigger: true,
			withValue: true,
			withClear: true,
			rootProps: { defaultValue: "a" },
		});

		await userEvent.click(page.getByRole("combobox").element());
		await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveFocus());

		await userEvent.click(page.getByTestId("clear").element());

		expect(page.getByRole("dialog").element()).not.toBe(null);
		expect(page.getByTestId("input").element()).toHaveFocus();
		expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
			"aria-selected",
			"false",
		);
	});

	it("is disabled when root disabled and does nothing on click", async () => {
		await render(ComboboxTree, {
			withPortal: false,
			withClear: true,
			rootProps: { defaultValue: "a", disabled: true },
		});

		const clear = page.getByTestId("clear").element();
		expect(clear).toHaveAttribute("disabled");

		dispatch(clear, "click");
		expect(page.getByTestId("clear").element()).not.toBe(null);
	});

	it("when root is readOnly it does nothing on click", async () => {
		await render(ComboboxTree, {
			withPortal: false,
			withClear: true,
			rootProps: { defaultValue: "a", readOnly: true },
		});

		const clear = page.getByTestId("clear").element();

		dispatch(clear, "click");
		expect(page.getByTestId("clear").element()).not.toBe(null);
	});

	it("clears selection without closing and restores popup input focus", async () => {
		await render(ComboboxPopupClear);

		await userEvent.click(page.getByTestId("trigger").element());

		const clear = await vi.waitFor(() => page.getByTestId("clear").element());

		await vi.waitFor(() => {
			expect(page.getByTestId("positioner").element()).toHaveAttribute("data-open", "");
		});
		expect(clear).toHaveClass("visible");
		expect(clear).toHaveAttribute("data-visible", "");

		await userEvent.click(clear);

		await vi.waitFor(() => {
			expect(clear).toHaveClass("hidden");
		});
		expect(clear).not.toHaveAttribute("data-visible");
		expect(page.getByRole("dialog").element()).not.toBe(null);
		expect(page.getByTestId("input").element()).toHaveFocus();
		expect(page.getByTestId("trigger").element()).toHaveTextContent("None");
		expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
			"aria-selected",
			"false",
		);
	});

	describe("animations", () => {
		it("triggers enter animation via data-starting-style when becoming visible", async ({
			onTestFinished,
		}) => {
			addIndicatorAnimation(onTestFinished);

			let animationFinished = false;
			const notifyAnimationFinished = () => {
				animationFinished = true;
			};

			await render(ComboboxTree, {
				rendered: A,
				withClear: true,
				clearProps: { class: "animation-test-indicator", ontransitionend: notifyAnimationFinished },
			});

			expect(page.getByTestId("clear").query()).toBe(null);

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await userEvent.click(page.getByRole("option", { name: "a" }).element());

			await vi.waitFor(() => {
				expect(animationFinished).toBe(true);
			});
			expect(page.getByTestId("clear").element()).not.toBe(null);
		});

		it("triggers exit animation via data-ending-style before unmount", async ({
			onTestFinished,
		}) => {
			addIndicatorAnimation(onTestFinished);

			let animationFinished = false;
			const notifyAnimationFinished = () => {
				animationFinished = true;
			};

			await render(ComboboxTree, {
				withPortal: false,
				withClear: true,
				clearProps: {
					class: "animation-test-indicator",
					keepMounted: true,
					ontransitionend: notifyAnimationFinished,
				},
				rootProps: { defaultValue: "a" },
			});

			const clear = page.getByTestId("clear").element();
			expect(clear).not.toBe(null);

			await userEvent.click(clear);

			await vi.waitFor(() => {
				expect(animationFinished).toBe(true);
			});
		});
	});
});
