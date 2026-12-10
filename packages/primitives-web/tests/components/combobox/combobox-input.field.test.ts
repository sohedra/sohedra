// Combobox.Input (field): [data-focused]; is removed when the focused input becomes disabled; is
// removed when the focused input unmounts; is removed when the focused trigger becomes disabled; is
// removed when the focused trigger unmounts

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFieldFocus from "./fixtures/combobox-field-focus.svelte";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";

/** React Testing Library's `fireEvent.blur`, which also dispatches `focusout`. */
function blur(element: Element, init?: FocusEventInit) {
	dispatch(element, "focusout", init);
	dispatch(element, "blur", init);
}

/** React Testing Library's `fireEvent.focus`, which also dispatches `focusin`. */
function focus(element: Element) {
	dispatch(element, "focusin");
	dispatch(element, "focus");
}

const selectOption = [
	{ value: "", text: "Select" },
	{ value: "1", text: "Option 1" },
];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("Field", () => {
		it("[data-focused]", async () => {
			await render(ComboboxFrame, {
				field: {},
				tree: { rendered: selectOption, withTrigger: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).not.toHaveAttribute("data-focused");
			expect(trigger).not.toHaveAttribute("data-focused");

			focus(input);

			expect(input).toHaveAttribute("data-focused", "");
			expect(trigger).toHaveAttribute("data-focused", "");

			blur(input);

			expect(input).not.toHaveAttribute("data-focused");
			expect(trigger).not.toHaveAttribute("data-focused");
		});

		describe("[data-focused] without a blur event", () => {
			it("is removed when the focused input becomes disabled", async () => {
				const view = await render(ComboboxFieldFocus, { part: "input" });

				const input = page.getByTestId("first").element();
				input.focus();
				await settle();

				expect(page.getByTestId("field").element()).toHaveAttribute("data-focused", "");

				await view.rerender({ disabled: true });

				expect(page.getByTestId("field").element()).not.toHaveAttribute("data-focused");
				expect(input).not.toHaveAttribute("data-focused");
			});

			it("is removed when the focused input unmounts", async () => {
				const view = await render(ComboboxFieldFocus, { part: "input" });

				page.getByTestId("first").element().focus();
				await settle();

				expect(page.getByTestId("field").element()).toHaveAttribute("data-focused", "");

				await view.rerender({ mounted: false });

				expect(page.getByTestId("field").element()).not.toHaveAttribute("data-focused");
			});

			it("is removed when the focused trigger becomes disabled", async () => {
				const view = await render(ComboboxFieldFocus, { part: "trigger" });

				const trigger = page.getByTestId("trigger").element();
				trigger.focus();
				await settle();

				expect(page.getByTestId("field").element()).toHaveAttribute("data-focused", "");

				await view.rerender({ disabled: true });

				expect(page.getByTestId("field").element()).not.toHaveAttribute("data-focused");
				expect(trigger).not.toHaveAttribute("data-focused");
			});

			it("is removed when the focused trigger unmounts", async () => {
				const view = await render(ComboboxFieldFocus, { part: "trigger" });

				page.getByTestId("trigger").element().focus();
				await settle();

				expect(page.getByTestId("field").element()).toHaveAttribute("data-focused", "");

				await view.rerender({ triggerMounted: false });

				expect(page.getByTestId("field").element()).not.toHaveAttribute("data-focused");
			});
		});
	});
});
