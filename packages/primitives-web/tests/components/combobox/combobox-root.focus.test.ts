// Combobox.Root (focus): moves focus from the hidden control to an external input; falls back to
// the trigger when the hidden control is focused; falls back to the trigger after an external input
// unmounts; moves hidden-control focus to the trigger when the input is inside the popup; safely…

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { hiddenInput } from "../../kit/kit-form.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("moves focus from the hidden control to an external input", async () => {
			await render(ComboboxTree, { withPortal: false });
			const visibleInput = page.getByTestId("input").element();
			const hidden = hiddenInput(document, "hidden");

			dispatch(hidden, "focus");

			expect(visibleInput).toHaveFocus();
		});

		it("falls back to the trigger when the hidden control is focused", async () => {
			await render(ComboboxTree, { withInput: false, withTrigger: true, withPortal: false });
			const hidden = hiddenInput(document, "hidden");

			dispatch(hidden, "focus");

			expect(page.getByTestId("trigger").element()).toHaveFocus();
		});

		it("falls back to the trigger after an external input unmounts", async () => {
			const view = await render(ComboboxTree, { withPortal: false });
			await view.rerender({ withInput: false, withTrigger: true });

			dispatch(hiddenInput(document, "hidden"), "focus");

			expect(page.getByTestId("trigger").element()).toHaveFocus();
		});

		it("moves hidden-control focus to the trigger when the input is inside the popup", async () => {
			await render(ComboboxTree, {
				rendered: [],
				inputInside: true,
				withTrigger: true,
				rootProps: { defaultOpen: true },
			});

			dispatch(hiddenInput(document, "hidden"), "focus");

			expect(page.getByTestId("trigger").element()).toHaveFocus();
		});

		it("safely handles hidden-control focus without a visible control", async () => {
			await render(ComboboxTree, { withInput: false, withPortal: false });
			const hidden = hiddenInput(document, "hidden");

			dispatch(hidden, "focus");

			expect(document.body).toHaveFocus();
		});
	});
});
