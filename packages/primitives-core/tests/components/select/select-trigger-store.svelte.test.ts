// SelectTriggerStore: the trigger's id and disabled state, its id in a Field's labelable, and the
// state it renders from its select and field.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	SelectTriggerStore,
	type SelectTriggerStoreProps,
} from "../../../src/components/select/index.js";
import { NULL_FIELD, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { createSelect, type SelectOptions, type SelectProps } from "../../kit/kit-select.svelte.js";

type MutableProps = { -readonly [K in keyof SelectTriggerStoreProps]: SelectTriggerStoreProps[K] };

/** The trigger as Select.Trigger builds it, connected, in a select with the items `a` and `b`. */
function setup(
	initial: Partial<MutableProps> = {},
	selectProps: Partial<SelectProps> = {},
	options: SelectOptions = {},
) {
	const select = createSelect(selectProps, options);
	select.addItems(["a", "b"]);
	const props = $state<MutableProps>({ id: undefined, disabled: false, ...initial });
	const trigger = new SelectTriggerStore(() => props, {
		select: select.store,
		defaultId: "trigger",
	});
	root(() => trigger.connect());
	flushSync();
	return { ...select, trigger, triggerProps: props };
}

describe("SelectTriggerStore", () => {
	it("refuses a press while the trigger or the select is disabled", () => {
		const { trigger, triggerProps, props } = setup();
		const press = { press: "mousedown", isAnchor: false } as const;
		expect(trigger.pressOpen(press)).toBe(true);
		triggerProps.disabled = true;
		expect(trigger.pressOpen(press)).toBe(null);
		triggerProps.disabled = false;
		props.disabled = true;
		expect(trigger.pressOpen(press)).toBe(null);
	});

	it("renders the select's state, and its placeholder while nothing is selected", () => {
		const { trigger } = setup();
		expect(trigger.state).toEqual({
			...NULL_FIELD.state,
			open: false,
			disabled: false,
			value: null,
			readOnly: false,
			required: false,
			popupSide: null,
			placeholder: true,
		});
	});

	it("follows the select's value, open, read-only and required state", () => {
		const { trigger, store, props } = setup({}, { readOnly: true, required: true });
		store.selection.setValue("b", changeDetails(REASONS.itemPress));
		store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { eventType: "click" });
		flushSync();
		expect(props.value).toBe("b");
		expect(trigger.state).toMatchObject({
			open: true,
			value: "b",
			readOnly: true,
			required: true,
			placeholder: false,
		});
	});

	it("takes its id from the prop, else the select's", () => {
		const { trigger, triggerProps } = setup({}, { id: "fruit" });
		expect(trigger.id).toBe("fruit");
		triggerProps.id = "own";
		expect(trigger.id).toBe("own");
	});

	it("is disabled by its own prop or its select", () => {
		const { trigger, triggerProps, props } = setup();
		expect(trigger.disabled).toBe(false);
		triggerProps.disabled = true;
		expect(trigger.disabled).toBe(true);
		triggerProps.disabled = false;
		props.disabled = true;
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
	});

	it("renders its field's state", () => {
		const { field, state } = fieldStandIn({ touched: true });
		const { trigger } = setup({}, {}, { field });
		expect(trigger.state).toMatchObject({ touched: true, disabled: false });
		state.disabled = true;
		expect(trigger.state).toMatchObject({ disabled: true });
	});

	it("registers its own id with its labelable, so a Field's label names it", () => {
		const registerControlId = vi.fn();
		const labelable = { ...NULL_LABELABLE, isNull: false, registerControlId };
		const { trigger } = setup({ id: "own" }, {}, { labelable });
		expect(trigger.controlId.value).toBe("own");
		expect(registerControlId).toHaveBeenCalledWith(expect.anything(), "own");
	});
});
