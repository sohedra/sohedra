// LabelableStore and LabelableControlId: which control a label points at, the label's id, the
// describing messages and their order, and a control's id in its labelable over its lifetime.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	LabelableControlId,
	type LabelableControlIdProps,
	LabelableStore,
	type LabelableView,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { root, track } from "../../kit/kit-effects.svelte.js";

type IdProps = { -readonly [K in keyof LabelableControlIdProps]: LabelableControlIdProps[K] };

/**
 * A labelable scope whose default id is `scope`, outside any other, and `control`, which builds a
 * control's id over `$state` props in a labelable (the scope unless given).
 */
function setup() {
	const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });

	function control(
		initial: Partial<IdProps> = {},
		defaultId = "control",
		labelable: LabelableView = store,
	) {
		const props = $state<IdProps>({ id: undefined, enabled: undefined, ...initial });
		const controlId = new LabelableControlId(() => props, { labelable, defaultId });
		/** Connects the id in an effect root, as a control does; returns the root's destroy. */
		const connect = () => {
			const destroy = root(() => controlId.connect());
			flushSync();
			return destroy;
		};
		return { props, controlId, connect };
	}

	return { store, control };
}

describe("LabelableStore", () => {
	describe("control id", () => {
		it("starts with its default id", () => {
			const { store } = setup();
			expect(store.isNull).toBe(false);
			expect(store.controlId).toBe("scope");
			expect(store.labelId).toBeUndefined();
			expect(store.messageIds).toEqual([]);
		});

		it("selects a registered id, keeping the current selection while it stays registered", () => {
			const { store } = setup();
			const a = Symbol("a");
			const b = Symbol("b");
			store.registerControlId(a, "id-a");
			expect(store.controlId).toBe("id-a");
			store.registerControlId(b, "id-b");
			expect(store.controlId).toBe("id-a");
			store.registerControlId(a, undefined);
			expect(store.controlId).toBe("id-b");
		});

		it("follows a source's new id when the current selection is no longer registered", () => {
			const { store } = setup();
			const a = Symbol("a");
			store.registerControlId(a, "id-a");
			store.registerControlId(a, "id-a2");
			expect(store.controlId).toBe("id-a2");
		});

		it("falls back to the first registration in order", () => {
			const { store } = setup();
			const a = Symbol("a");
			const b = Symbol("b");
			const c = Symbol("c");
			store.registerControlId(a, "id-a");
			store.registerControlId(b, "id-b");
			store.registerControlId(c, "id-c");
			store.registerControlId(a, undefined);
			expect(store.controlId).toBe("id-b");
		});

		it("keeps a registered null, so the label omits `for`", () => {
			const { store } = setup();
			store.registerControlId(Symbol(), null);
			expect(store.controlId).toBeNull();
		});

		it("keeps the last selection once nothing is registered", () => {
			const { store } = setup();
			const a = Symbol("a");
			store.registerControlId(a, "id-a");
			store.registerControlId(a, undefined);
			expect(store.controlId).toBe("id-a");
		});

		it("resets to the default id only when nothing is registered", () => {
			const { store } = setup();
			const a = Symbol("a");
			store.registerControlId(a, "id-a");
			store.resetControlId();
			expect(store.controlId).toBe("id-a");
			store.registerControlId(a, undefined);
			store.resetControlId();
			expect(store.controlId).toBe("scope");
		});
	});

	describe("label and messages", () => {
		it("keeps the newest label's id; a stale release is ignored", () => {
			const { store } = setup();
			const releaseA = store.labelClaim.claim({}, "label-a");
			expect(store.labelId).toBe("label-a");
			const releaseB = store.labelClaim.claim({}, "label-b");
			releaseA();
			expect(store.labelId).toBe("label-b");
			releaseB();
			expect(store.labelId).toBeUndefined();
		});

		it("adds and removes message ids", () => {
			const { store } = setup();
			const removeA = store.addMessageId("desc");
			const removeB = store.addMessageId("error");
			expect(store.messageIds).toEqual(["desc", "error"]);
			removeA();
			expect(store.messageIds).toEqual(["error"]);
			removeB();
			expect(store.messageIds).toEqual([]);
		});

		it("merges external, parent and own message ids into describedBy, de-duplicated", () => {
			const parent = new LabelableStore({ defaultId: "parent", parent: NULL_LABELABLE });
			parent.addMessageId("fieldset-desc");
			const store = new LabelableStore({ defaultId: "scope", parent: parent });
			store.addMessageId("desc");
			store.addMessageId("ext");
			expect(store.describedBy("ext other")).toBe("ext other fieldset-desc desc");
			expect(store.describedBy(undefined)).toBe("fieldset-desc desc ext");
			expect(store.describedBy(null)).toBe("fieldset-desc desc ext");
		});

		it("has no describedBy without any ids", () => {
			const { store } = setup();
			expect(store.describedBy(undefined)).toBeUndefined();
			expect(store.describedBy("")).toBeUndefined();
			expect(NULL_LABELABLE.describedBy("")).toBeUndefined();
			expect(NULL_LABELABLE.describedBy("ext")).toBe("ext");
		});

		it("re-derives describedBy as message ids change", () => {
			const { store } = setup();
			const seen = track(() => store.describedBy(undefined));
			const remove = store.addMessageId("desc");
			flushSync();
			remove();
			flushSync();
			expect(seen.runs).toEqual([undefined, "desc", undefined]);
		});
	});
});

describe("LabelableStore with reserved ids", () => {
	const RESERVED = { label: "l", description: "d", error: "e" };

	it("names the description and the error it expects until its first effects run", () => {
		const showsError = $state({ value: true });
		const store = new LabelableStore({
			defaultId: "scope",
			parent: NULL_LABELABLE,
			reserved: RESERVED,
			expects: { description: () => true, error: () => showsError.value },
		});
		expect(store.labelId).toBeUndefined();
		expect(store.describedBy(undefined)).toBe("d e");
		showsError.value = false;
		expect(store.describedBy(undefined)).toBe("d");

		root(() => store.connect());
		flushSync();

		expect(store.describedBy(undefined)).toBeUndefined();
	});

	it("names a label, description or error once its part takes the reserved id", () => {
		const store = new LabelableStore({
			defaultId: "scope",
			parent: NULL_LABELABLE,
			reserved: RESERVED,
		});
		store.labelClaim.reserve?.();
		store.errorClaim.reserve?.()?.assume(undefined);

		expect(store.labelId).toBe("l");
		expect(store.describedBy(undefined)).toBeUndefined();
	});

	it("keeps claimed messages after the reserved ones, in claim order", () => {
		const store = new LabelableStore({
			defaultId: "scope",
			parent: NULL_LABELABLE,
			reserved: RESERVED,
		});
		root(() => store.connect());
		flushSync();

		store.descriptionClaim.claim({}, "extra");
		store.errorClaim.reserve?.()?.claim({}, "e");
		store.descriptionClaim.reserve?.()?.claim({}, "d");

		expect(store.describedBy(undefined)).toBe("d e extra");
	});
});

describe("LabelableControlId", () => {
	it("renders the scope's id before registering, then its own", () => {
		const { store, control } = setup();
		const { controlId, connect } = control({ id: "own" });
		// As server-rendered: the label's `for` and the control's `id` agree.
		expect(controlId.value).toBe("scope");
		connect();
		expect(store.controlId).toBe("own");
		expect(controlId.value).toBe("own");
	});

	it("uses its own id, else its default id, outside a labelable scope", () => {
		const { control } = setup();
		const { props, controlId, connect } = control({ id: "own" }, "control", NULL_LABELABLE);
		connect();
		expect(controlId.value).toBe("own");
		props.id = undefined;
		flushSync();
		expect(controlId.value).toBe("control");
	});

	it("ignores the scope's id when disabled", () => {
		const { store, control } = setup();
		const { props, controlId, connect } = control({ enabled: false });
		expect(controlId.value).toBe("control");
		props.id = "own";
		expect(controlId.value).toBe("own");
		connect();
		expect(store.controlId).toBe("scope");
	});

	it("follows id changes, and registers its default id once the explicit id is removed", () => {
		const { store, control } = setup();
		const { props, controlId, connect } = control({ id: "own" });
		connect();
		props.id = "renamed";
		flushSync();
		expect(store.controlId).toBe("renamed");
		props.id = undefined;
		flushSync();
		expect(store.controlId).toBe("control");
		expect(controlId.value).toBe("control");
	});

	it("resets the scope to its default id when it has no id of its own", () => {
		const { store, control } = setup();
		const outgoing = control({ id: "old" }, "c1");
		const release = outgoing.connect();
		expect(store.controlId).toBe("old");
		release();
		// Nothing registered: the stale selection stays until a replacement resets it.
		expect(store.controlId).toBe("old");

		const replacement = control({}, "c2");
		replacement.connect();
		expect(store.controlId).toBe("scope");
		expect(replacement.controlId.value).toBe("scope");
	});

	it("unregisters when disabled and when destroyed", () => {
		const { store, control } = setup();
		const own = control({ id: "own" }, "c1");
		const other = control({ id: "other" }, "c2");
		own.connect();
		const releaseOther = other.connect();
		expect(store.controlId).toBe("own");

		own.props.enabled = false;
		flushSync();
		expect(store.controlId).toBe("other");

		own.props.enabled = true;
		flushSync();
		// `other` is still registered, so the selection stays.
		expect(store.controlId).toBe("other");

		releaseOther();
		expect(store.controlId).toBe("own");
	});

	it("does what the control in it claimed when its label is pressed", () => {
		const labelable = new LabelableStore({ defaultId: "control", parent: NULL_LABELABLE });
		const pressed: unknown[] = [];
		labelable.press("unclaimed");
		const release = labelable.pressClaim.claim({}, (event) => pressed.push(event));
		labelable.press("claimed");
		release();
		labelable.press("released");
		expect(pressed).toEqual(["claimed"]);
	});

	it("does what the first of several controls claimed, while that one is there", () => {
		const labelable = new LabelableStore({ defaultId: "control", parent: NULL_LABELABLE });
		const pressed: string[] = [];
		const claim = (name: string) => labelable.pressClaim.claim({ name }, () => pressed.push(name));
		const releaseFirst = claim("first");
		claim("second");
		labelable.press(null);
		releaseFirst();
		labelable.press(null);
		expect(pressed).toEqual(["first", "second"]);
	});
});
