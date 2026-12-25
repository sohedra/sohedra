// ComboboxStore's form side: the names and values its hidden inputs submit, which input owns the
// form value, autofill on the hidden input, an item press that submits the form, and (through
// ComboboxForceMount) closed typeahead and autofill mounting the items unless `items` names them.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxForceMount } from "../../../src/components/combobox/combobox-force-mount.svelte.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const noLabel = () => null;

function setup(view: { mode?: "single" | "multiple" | "none"; hasItems?: boolean }) {
	return new ComboboxForceMount({
		mode: view.mode ?? "single",
		items: { hasItems: view.hasItems ?? false },
		values: ["us", "ca"],
		itemToStringValue: undefined,
		itemToStringLabel: undefined,
	});
}

describe("ComboboxForceMount", () => {
	it("mounts rendered items, and never items the `items` prop gives", () => {
		const rendered = setup({});
		rendered.forceMount();
		expect(rendered.current).toBe(true);
		const derived = setup({ hasItems: true });
		derived.forceMount();
		expect(derived.current).toBe(false);
	});

	it("mounts for autofill unless the items name the text, and only in single mode", () => {
		const named = setup({ hasItems: true });
		named.forceMountItems("CA");
		expect(named.current).toBe(false);
		named.forceMountItems("Canada");
		expect(named.current).toBe(true);
		const multiple = setup({ mode: "multiple" });
		multiple.forceMountItems("Canada");
		expect(multiple.current).toBe(false);
	});
});

describe("ComboboxStore", () => {
	describe("form", () => {
		it("submits a single selection's serialized value from the named hidden input", () => {
			const { store } = createCombobox({ items: ["a", "b"], name: "letter", defaultValue: "b" });
			expect(store.form.name).toBe("letter");
			expect(store.form.hiddenInputName).toBe("letter");
			expect(store.form.serializedValue).toBe("b");
			expect(store.form.hiddenInputId).toBe(undefined);
			expect(store.fieldValue).toBe("b");
		});

		it("gives an unnamed hidden input an id, so a native label can find it", () => {
			const { store } = createCombobox({ items: ["a"] });
			expect(store.form.hiddenInputName).toBe(undefined);
			expect(store.form.hiddenInputId).toBe("combobox-hidden-input");
		});

		it("submits each value of a multiple selection from its own hidden input", () => {
			const { store } = createCombobox({
				items: ["a", "b", "c"],
				name: "letters",
				multiple: true,
				defaultValue: ["a", "c"],
			});
			expect(store.form.serializedValues).toEqual(["a", "c"]);
			expect(store.form.hiddenInputsName).toBe("letters");
			expect(store.form.hiddenInputName).toBe(undefined);
			expect(store.form.serializedValue).toBe("");
		});

		it("serializes object values with itemToStringValue", () => {
			const { store } = createCombobox({
				items: [{ id: "ca" }, { id: "de" }],
				defaultValue: { id: "de" },
				itemToStringValue: (item: { id: string }) => item.id,
			});
			expect(store.form.serializedValue).toBe("de");
		});

		it("lets an autocomplete's outside input submit its text once hydrated", () => {
			const { store } = createAutocomplete({ name: "search", defaultValue: "al" });
			store.elements.setInput(element("input"), false);
			flushSync();
			expect(store.fieldValue).toBe("al");
			expect(store.inputOwnsFormValue).toBe(true);
			expect(store.form.hiddenInputName).toBe(undefined);
			expect(store.form.serializedValue).toBe("al");
		});

		it("lets the hidden input submit an autocomplete whose input sits in the popup", () => {
			const { store, props } = createAutocomplete({ name: "search" });
			store.elements.setInput(element("input"), true);
			flushSync();
			expect(store.inputOwnsFormValue).toBe(false);
			expect(store.form.hiddenInputName).toBe("search");
			props.inline = true;
			flushSync();
			expect(store.inputOwnsFormValue).toBe(true);
		});

		it("takes the form id the Root names", () => {
			const { store } = createCombobox({ form: "checkout" });
			expect(store.form.formId).toBe("checkout");
		});

		describe("autofill on the hidden input", () => {
			it("selects the item whose serialized value or label the text names", () => {
				const onValueChange = vi.fn();
				const { store } = createCombobox({
					items: [
						{ code: "ca", name: "Canada" },
						{ code: "de", name: "Germany" },
					],
					itemToStringValue: (item: { code: string }) => item.code,
					itemToStringLabel: (item: { name: string }) => item.name,
					onValueChange,
				});
				expect(store.inputTextSet("de", noLabel, event("input"))).toBe(true);
				expect(store.value).toEqual({ code: "de", name: "Germany" });
				expect(store.inputTextSet("Canada", noLabel, event("input"))).toBe(true);
				expect(store.value).toEqual({ code: "ca", name: "Canada" });
				expect(onValueChange).toHaveBeenCalledTimes(2);
			});

			it("selects by a rendered item's label when no value or label matches", () => {
				const { store } = createCombobox({ items: ["us", "fr"] });
				const labels = ["United States", "France"];
				expect(store.inputTextSet("France", (index) => labels[index], event("input"))).toBe(true);
				expect(store.value).toBe("fr");
			});

			it("keeps the value, and asks for it to show again, for text that matches nothing", () => {
				const { store } = createCombobox({ items: ["a", "b"], defaultValue: "a" });
				expect(store.inputTextSet("z", noLabel, event("input"))).toBe(false);
				expect(store.value).toBe("a");
				expect(store.inputTextSet("a", noLabel, event("input"))).toBe(true);
			});

			it("ignores the text in multiple mode, and while disabled or read-only", () => {
				for (const props of [{ multiple: true }, { disabled: true }, { readOnly: true }]) {
					const { store } = createCombobox({ items: ["a", "b"], ...props });
					expect(store.inputTextSet("b", noLabel, event("input"))).toBe(false);
					expect(store.hasSelectedValue).toBe(false);
				}
			});

			it("takes the text as the value of an autocomplete whose input is in the popup", () => {
				const { store } = createAutocomplete({ items: ["alpha"] });
				store.elements.setInput(element("input"), true);
				flushSync();
				expect(store.inputTextSet("alp", noLabel, event("input"))).toBe(true);
				expect(store.inputValue).toBe("alp");
			});

			it("ignores the text while an autocomplete's own input submits the value", () => {
				const { store } = createAutocomplete({ items: ["alpha"], defaultValue: "al" });
				store.elements.setInput(element("input"), false);
				flushSync();
				expect(store.inputTextSet("alp", noLabel, event("input"))).toBe(false);
				expect(store.inputValue).toBe("al");
			});
		});

		describe("submitOnItemClick", () => {
			it("asks the form of the hidden input, else of the input, to submit", () => {
				const requestSubmit = vi.fn();
				const hidden = element("hidden input");
				const input = element("input");
				const inForm = vi.fn((target: Element) => target === hidden);
				const { store } = createCombobox(
					{ items: ["a"] },
					{ platformView: { inForm }, form: { requestSubmit } },
				);
				store.elements.setInput(input, false);
				store.elements.setHiddenInput(hidden);
				store.submitForm();
				expect(requestSubmit).toHaveBeenLastCalledWith(hidden);

				inForm.mockReturnValue(false);
				store.submitForm();
				expect(requestSubmit).toHaveBeenLastCalledWith(input);
			});

			it("requests nothing without an input", () => {
				const requestSubmit = vi.fn();
				const { store } = createCombobox({ items: ["a"] }, { form: { requestSubmit } });
				store.submitForm();
				expect(requestSubmit).not.toHaveBeenCalled();
			});
		});
	});
});
