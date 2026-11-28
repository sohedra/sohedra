// FieldsetStore: disabled by its own prop or an enclosing fieldset, and its legend's id.
import { describe, expect, it } from "vitest";

import { FieldsetStore, type FieldsetStoreProps } from "../../../src/components/fieldset/index.js";
import {
	type FieldsetView as FieldsetContextValue,
	NULL_FIELDSET,
} from "../../../src/foundation/form/index.js";

type MutableProps = { -readonly [K in keyof FieldsetStoreProps]: FieldsetStoreProps[K] };

function createProps(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({ disabled: undefined, ...initial });
	return props;
}

function createStore(props: FieldsetStoreProps, parent: FieldsetContextValue) {
	return new FieldsetStore(() => props, { parent });
}

describe("FieldsetStore", () => {
	it("is enabled by default", () => {
		const store = createStore(createProps(), NULL_FIELDSET);
		expect(store.disabled).toBe(false);
		expect(store.state).toEqual({ disabled: false });
		expect(store.legendId).toBeUndefined();
	});

	it("is disabled by its own prop", () => {
		const props = createProps();
		const store = createStore(props, NULL_FIELDSET);
		props.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.state).toEqual({ disabled: true });
	});

	it("is disabled by an enclosing fieldset", () => {
		const parentProps = createProps();
		const parent = createStore(parentProps, NULL_FIELDSET);
		const props = createProps({ disabled: false });
		const store = createStore(props, parent);
		expect(store.disabled).toBe(false);
		parentProps.disabled = true;
		expect(store.disabled).toBe(true);
		// The parent wins over an explicit `false`.
		expect(store.state.disabled).toBe(true);
		parentProps.disabled = false;
		expect(store.disabled).toBe(false);
	});

	it("does not disable its parent", () => {
		const parent = createStore(createProps(), NULL_FIELDSET);
		const props = createProps({ disabled: true });
		createStore(props, parent);
		expect(parent.disabled).toBe(false);
	});

	it("keeps the newest legend's id; a stale release is ignored", () => {
		const store = createStore(createProps(), NULL_FIELDSET);
		const releaseA = store.registerLegendId({}, "legend-a");
		expect(store.legendId).toBe("legend-a");
		const releaseB = store.registerLegendId({}, "legend-b");
		expect(store.legendId).toBe("legend-b");
		releaseA();
		expect(store.legendId).toBe("legend-b");
		releaseB();
		expect(store.legendId).toBeUndefined();
	});
});
