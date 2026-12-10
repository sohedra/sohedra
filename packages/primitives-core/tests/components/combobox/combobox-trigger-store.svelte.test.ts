// ComboboxTriggerStore: the trigger's disabled state, its id (the combobox's while the input is
// inside the popup), and the state it renders from its combobox.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import type { ComboboxTriggerComboboxPort } from "../../../src/components/combobox/combobox-trigger-store.svelte.js";
import { ComboboxTriggerStore } from "../../../src/components/combobox/index.js";
import { NULL_FIELD, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";

type Combobox = {
	-readonly [K in keyof ComboboxTriggerComboboxPort]: ComboboxTriggerComboboxPort[K];
};

function setup(initial: Partial<Combobox> = {}) {
	const combobox = $state<Combobox>({
		id: "combobox",
		disabled: false,
		readOnly: false,
		inputInsidePopup: false,
		mode: "single",
		hasSelectedValue: false,
		open: false,
		popupSide: null,
		listEmpty: false,
		fieldState: NULL_FIELD.state,
		labelable: NULL_LABELABLE,
		...initial,
	});
	const props = $state<{ id: string | undefined; disabled: boolean }>({
		id: undefined,
		disabled: false,
	});
	const trigger = new ComboboxTriggerStore(() => props, { combobox, defaultId: "trigger" });
	root(() => trigger.connect());
	flushSync();
	return { trigger, combobox, props };
}

describe("ComboboxTriggerStore", () => {
	it("is disabled by its own prop or by its combobox", () => {
		const { trigger, combobox, props } = setup();
		expect(trigger.disabled).toBe(false);
		props.disabled = true;
		expect(trigger.disabled).toBe(true);
		props.disabled = false;
		combobox.disabled = true;
		expect(trigger.disabled).toBe(true);
	});

	it("takes the combobox's id only while the input is inside the popup", () => {
		const { trigger, combobox, props } = setup();
		expect(trigger.id).toBe(undefined);
		props.id = "own";
		expect(trigger.id).toBe("own");
		props.id = undefined;
		combobox.inputInsidePopup = true;
		expect(trigger.id).toBe("combobox");
	});

	it("renders its combobox's state, with a placeholder while a selecting combobox has no value", () => {
		const { trigger, combobox } = setup({ open: true, popupSide: "bottom", listEmpty: true });
		expect(trigger.state).toEqual({
			...NULL_FIELD.state,
			open: true,
			disabled: false,
			readOnly: false,
			popupSide: "bottom",
			listEmpty: true,
			placeholder: true,
		});
		combobox.hasSelectedValue = true;
		expect(trigger.state.placeholder).toBe(false);
		combobox.hasSelectedValue = false;
		combobox.mode = "none";
		expect(trigger.state.placeholder).toBe(false);
	});
});
