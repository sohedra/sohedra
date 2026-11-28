// FieldItemStore: disabled by its field or its own prop, over its field's state.
import { describe, expect, it } from "vitest";

import { FieldItemStore } from "../../../src/components/field/index.js";
import {
	type FieldRootView as FieldRootContextValue,
	NULL_FIELD,
} from "../../../src/foundation/form/index.js";

function createField() {
	const s = $state({ disabled: false, touched: false });
	const field = {
		...NULL_FIELD,
		isNull: false,
		get disabled() {
			return s.disabled;
		},
		get state() {
			return { ...NULL_FIELD.state, disabled: s.disabled, touched: s.touched };
		},
	} satisfies FieldRootContextValue;
	return { field, s };
}

describe("FieldItemStore", () => {
	it("is disabled by its field or its own prop", () => {
		const { field, s } = createField();
		const props = $state<{ disabled: boolean | undefined }>({ disabled: undefined });
		const store = new FieldItemStore(() => props, { field });
		expect(store.disabled).toBe(false);
		s.disabled = true;
		expect(store.disabled).toBe(true);
		s.disabled = false;
		props.disabled = true;
		expect(store.disabled).toBe(true);
	});

	it("extends its field's state with its own disabled state", () => {
		const { field, s } = createField();
		const store = new FieldItemStore(() => ({ disabled: true }), { field });
		s.touched = true;
		expect(store.state).toEqual({ ...NULL_FIELD.state, touched: true, disabled: true });
	});
});
