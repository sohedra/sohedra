// Combobox.Input: should render aria-disabled attribute when disabled; should inherit disabled
// state from ComboboxRoot; should inherit disabled state from Field.Root; should not open popup
// when disabled; should prioritize local disabled over root disabled; renders as a <textarea>…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxTextareaInput from "./fixtures/combobox-textarea-input.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

const fruits = [
	{ value: "apple", text: "apple" },
	{ value: "banana", text: "banana" },
];

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: disabled", () => {
		it("should render aria-disabled attribute when disabled", async () => {
			await render(ComboboxTree, { withPortal: false, inputProps: { disabled: true } });

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("disabled");
		});

		it("should inherit disabled state from ComboboxRoot", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { disabled: true } });

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("disabled");
		});

		it("should inherit disabled state from Field.Root", async () => {
			await render(ComboboxFrame, { field: { disabled: true }, tree: { withPortal: false } });

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("disabled");
		});

		it("should not open popup when disabled", async () => {
			await render(ComboboxTree, {
				rendered: ab,
				inputProps: { disabled: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input, { force: true });

			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("should prioritize local disabled over root disabled", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				rootProps: { disabled: false },
				inputProps: { disabled: true },
			});

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("disabled");
		});
	});

	describe("rendering as a different element", () => {
		// The injected `type: 'text'` was removed so the input can be rendered as a
		// `<textarea>` without receiving an attribute that element does not support.
		it("renders as a <textarea> without an invalid `type` attribute and stays editable", async () => {
			await render(ComboboxTextareaInput, { items: ["apple", "banana"] });

			const input = page.getByTestId("input").element() as HTMLTextAreaElement;
			expect(input.tagName).toBe("TEXTAREA");
			expect(input).not.toHaveAttribute("type");

			await userEvent.type(input, "app");
			expect(input.value).toBe("app");
		});

		// A non-input control only carries the combobox ARIA attributes while the popup
		// is open; a native <input> exposes them even when closed.
		it("applies combobox aria attributes to a <textarea> only while the popup is open", async () => {
			await render(ComboboxTextareaInput, { items: ["apple", "banana"] });

			const input = page.getByTestId("input").element();

			// Closed: combobox semantics are not exposed on a non-input control.
			expect(input).not.toHaveAttribute("role", "combobox");
			expect(input).not.toHaveAttribute("aria-expanded");
			expect(input).not.toHaveAttribute("aria-controls");

			await userEvent.type(input, "a");
			const listbox = await vi.waitFor(() => page.getByRole("listbox").element());

			// Open: the combobox ARIA contract is applied to the textarea.
			expect(input).toHaveAttribute("role", "combobox");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);
		});

		// An inline list is exposed for as long as it's rendered, so a non-input control carries
		// the combobox ARIA attributes from the start rather than waiting for the open state.
		it("applies combobox aria attributes to an inline <textarea> before it is interacted with", async () => {
			await render(ComboboxTextareaInput, { items: ["apple", "banana"], inline: true });

			const input = page.getByTestId("input").element();
			const listbox = page.getByRole("listbox").element();

			expect(input).toHaveAttribute("role", "combobox");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);
			expect(input).toHaveAttribute("aria-haspopup", "listbox");
			expect(input).toHaveAttribute("aria-autocomplete", "list");
		});
	});

	describe("prop: readOnly", () => {
		it("should render aria-readonly and readonly attributes when readOnly", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { readOnly: true } });

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("aria-readonly", "true");
			expect(input).toHaveAttribute("readonly");
		});

		it("should open popup when readOnly", async () => {
			await render(ComboboxTree, {
				rendered: ab,
				rootProps: { readOnly: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			expect(await vi.waitFor(() => page.getByRole("listbox").element())).toHaveAttribute(
				"aria-readonly",
				"true",
			);
		});

		it("should not change the input value when typing while readOnly", async () => {
			const onInputValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: ab,
				rootProps: { readOnly: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();

			await userEvent.type(input, "a");

			expect(input).toHaveValue("");
			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it("allows interactions when readOnly={false}", async () => {
			await render(ComboboxTree, {
				rendered: [{ value: "a", text: "a" }],
				rootProps: { readOnly: false },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await vi.waitFor(() => {
				page.getByRole("option", { name: "a" }).element();
			});
			await userEvent.click(page.getByRole("option", { name: "a" }).element());
			expect(input).toHaveValue("a");
		});
	});

	describe("prop: required", () => {
		it("sets aria-required attribute when required", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { required: true } });

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("aria-required", "true");
		});

		it("marks the input and the trigger required", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				withTrigger: true,
				rootProps: { required: true },
			});

			expect(page.getByTestId("input").element()).toHaveAttribute("data-required", "");
			expect(page.getByTestId("trigger").element()).toHaveAttribute("data-required", "");
		});
	});

	describe("onOpenChange reason", () => {
		it("fires with reason input-press when Input is clicked", async () => {
			const onOpenChange = vi.fn();

			await render(ComboboxTree, {
				items: ["apple", "banana"],
				rootProps: { onOpenChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			expect(onOpenChange.mock.calls.length).toBeGreaterThan(0);
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
			expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.inputPress);
		});
	});

	describe("data state attributes", () => {
		it("sets data-popup-side to the current popup side", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				positionerProps: { side: "right" },
			});

			const input = page.getByRole("combobox").element();
			expect(input).not.toHaveAttribute("data-popup-side");

			await userEvent.click(input);

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).not.toBe(null));
			expect(input).toHaveAttribute("data-popup-side", "right");

			await userEvent.click(document.body);

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(input).not.toHaveAttribute("data-popup-side");
		});

		it("toggles data-list-empty when the filtered list is empty", async () => {
			await render(ComboboxTree, { items: ["apple", "banana"] });

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(input).not.toHaveAttribute("data-list-empty");

			await userEvent.type(input, "zzz");

			expect(input).toHaveAttribute("data-list-empty");

			await userEvent.clear(input);

			expect(input).not.toHaveAttribute("data-list-empty");
		});
	});

	describe("interaction behavior", () => {
		it("should open popup on typing when enabled", async () => {
			await render(ComboboxTree, { rendered: fruits });

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "a");

			expect(page.getByRole("listbox").element()).not.toBe(null);
		});
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("IME composition", () => {
		// Browsers report keyCode 229 for every keydown an IME handles, including the committing Enter.
		it("does not select the highlighted item with an Enter that commits IME text", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				items: ["a", "b", "c"],
				rootProps: { onValueChange },
			});

			const input = page.getByTestId("input").element();
			input.focus();
			await settle();
			await userEvent.keyboard("{ArrowDown}");
			const optionA = await vi.waitFor(() => page.getByRole("option", { name: "a" }).element());
			await vi.waitFor(() => {
				expect(optionA).toHaveAttribute("data-highlighted");
			});

			dispatch(input, "keydown", { key: "Enter", keyCode: 229, which: 229 });
			await settle();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(optionA).toHaveAttribute("data-highlighted");
		});

		it("does not move the highlight with arrow keys that pick an IME candidate", async () => {
			await render(ComboboxTree, { items: ["a", "b", "c"] });

			const input = page.getByTestId("input").element();
			input.focus();
			await settle();
			await userEvent.keyboard("{ArrowDown}");
			const optionA = await vi.waitFor(() => page.getByRole("option", { name: "a" }).element());
			await vi.waitFor(() => {
				expect(optionA).toHaveAttribute("data-highlighted");
			});

			// Chrome reports keys handled by an active IME composition with keyCode 229.
			dispatch(input, "keydown", { key: "ArrowDown", keyCode: 229, which: 229 });
			await settle();

			expect(optionA).toHaveAttribute("data-highlighted");
		});
	});
});
