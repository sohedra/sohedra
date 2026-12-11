// ComboboxClearStore: whether there is something to clear, its state, and its press, which clears
// the input and the selection unless the button or combobox refuses changes.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxClearStore } from "../../../src/components/combobox/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

function connect({ store, platform }: ReturnType<typeof createCombobox>) {
	const props = $state({ disabled: false });
	const clear = new ComboboxClearStore(() => props, {
		combobox: store,
		scheduler: platform.scheduler,
	});
	root(() => clear.connect());
	flushSync();
	return { clear, clearProps: props };
}

describe("ComboboxClearStore", () => {
	it("is visible while a single combobox has a value", () => {
		const combobox = createCombobox({ defaultValue: "a" });
		const { props } = combobox;
		const { clear } = connect(combobox);
		expect(clear.visible).toBe(true);
		props.value = null;
		expect(clear.visible).toBe(false);
	});

	it("is visible while a multiple combobox has values", () => {
		const combobox = createCombobox({ multiple: true, defaultValue: [] });
		const { props } = combobox;
		const { clear } = connect(combobox);
		expect(clear.visible).toBe(false);
		props.value = ["a"];
		expect(clear.visible).toBe(true);
	});

	it("is visible while an autocomplete's input holds text", () => {
		const combobox = createAutocomplete({ defaultValue: "" });
		const { props } = combobox;
		const { clear } = connect(combobox);
		expect(clear.visible).toBe(false);
		props.value = "al";
		expect(clear.visible).toBe(true);
	});

	it("clears the selection and the input when pressed", () => {
		const onValueChange = vi.fn();
		const onInputValueChange = vi.fn();
		const combobox = createCombobox({
			defaultValue: "a",
			onValueChange,
			onInputValueChange,
		});
		const { props } = combobox;
		const { clear } = connect(combobox);
		expect(clear.press(event("click"))).toBe(true);
		flushSync();
		expect(props.value).toBe(null);
		expect(onValueChange).toHaveBeenCalledWith(
			null,
			expect.objectContaining({ reason: "clear-press" }),
		);
		expect(onInputValueChange).toHaveBeenCalledWith(
			"",
			expect.objectContaining({ reason: "clear-press" }),
		);
	});

	it("refuses a press while disabled or read-only", () => {
		const onValueChange = vi.fn();
		const combobox = createCombobox({ defaultValue: "a", onValueChange });
		const { props } = combobox;
		const { clear, clearProps } = connect(combobox);
		clearProps.disabled = true;
		expect(clear.state.disabled).toBe(true);
		expect(clear.press(event("click"))).toBe(false);
		clearProps.disabled = false;
		props.readOnly = true;
		expect(clear.press(event("click"))).toBe(false);
		expect(onValueChange).not.toHaveBeenCalled();
	});
});
