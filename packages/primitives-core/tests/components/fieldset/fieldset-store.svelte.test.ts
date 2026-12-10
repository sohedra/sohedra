// FieldsetStore: disabled by its own prop or an enclosing fieldset, and its legend's id, which it
// names before its first effects run.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FieldsetStore, type FieldsetStoreProps } from "../../../src/components/fieldset/index.js";
import { type FieldsetView, NULL_FIELDSET } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";

type MutableProps = { -readonly [K in keyof FieldsetStoreProps]: FieldsetStoreProps[K] };

/**
 * The store as Fieldset.Root builds it, over `$state` props, inside `parent` when given, connected
 * and past its first effects.
 */
function setup(initial: Partial<MutableProps> = {}, parent: FieldsetView = NULL_FIELDSET) {
	const props = $state<MutableProps>({ disabled: undefined, ...initial });
	const store = new FieldsetStore(() => props, { parent, legendId: "legend" });
	root(() => store.connect());
	flushSync();
	return { store, props };
}

describe("FieldsetStore", () => {
	it("is enabled by default", () => {
		const { store } = setup();
		expect(store.disabled).toBe(false);
		expect(store.state).toEqual({ disabled: false });
		expect(store.legendId).toBeUndefined();
	});

	it("is disabled by its own prop", () => {
		const { store, props } = setup();
		props.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.state).toEqual({ disabled: true });
	});

	it("is disabled by an enclosing fieldset", () => {
		const parent = setup();
		const { store } = setup({ disabled: false }, parent.store);
		expect(store.disabled).toBe(false);
		parent.props.disabled = true;
		expect(store.disabled).toBe(true);
		// The parent wins over an explicit `false`.
		expect(store.state.disabled).toBe(true);
		parent.props.disabled = false;
		expect(store.disabled).toBe(false);
	});

	it("does not disable its parent", () => {
		const parent = setup();
		setup({ disabled: true }, parent.store);
		expect(parent.store.disabled).toBe(false);
	});

	it("keeps the newest legend's id; a stale release is ignored", () => {
		const { store } = setup();
		const releaseA = store.registerLegendId({}, "legend-a");
		expect(store.legendId).toBe("legend-a");
		const releaseB = store.registerLegendId({}, "legend-b");
		expect(store.legendId).toBe("legend-b");
		releaseA();
		expect(store.legendId).toBe("legend-b");
		releaseB();
		expect(store.legendId).toBeUndefined();
	});

	it("names its legend's reserved id until its first effects run", () => {
		const store = new FieldsetStore(() => ({ disabled: undefined }), {
			parent: NULL_FIELDSET,
			legendId: "legend",
		});
		expect(store.legendId).toBe("legend");

		root(() => store.connect());
		flushSync();

		expect(store.legendId).toBeUndefined();
	});
});
