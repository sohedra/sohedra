// FieldItemStore: disabled by its field or its own prop, over its field's state.

import { describe, expect, it } from "vitest";

import { FieldItemStore } from "../../../src/components/field/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";

/** The store as Field.Item builds it, over `$state` props, in a field stand-in. */
function setup(initial: { disabled?: boolean } = {}) {
	const { field, state } = fieldStandIn();
	const props = $state<{ disabled: boolean | undefined }>({ disabled: initial.disabled });
	const store = new FieldItemStore(() => props, { field });
	return { store, props, fieldState: state };
}

describe("FieldItemStore", () => {
	it("is disabled by its field or its own prop", () => {
		const { store, props, fieldState } = setup();
		expect(store.disabled).toBe(false);
		fieldState.disabled = true;
		expect(store.disabled).toBe(true);
		fieldState.disabled = false;
		props.disabled = true;
		expect(store.disabled).toBe(true);
	});

	it("extends its field's state with its own disabled state", () => {
		const { store, fieldState } = setup({ disabled: true });
		fieldState.touched = true;
		expect(store.state).toEqual({ ...NULL_FIELD.state, touched: true, disabled: true });
	});
});
