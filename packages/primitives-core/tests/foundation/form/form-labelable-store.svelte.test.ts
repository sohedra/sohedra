// LabelableStore and LabelableControlId: which control a label points at, the label's id, the
// describing messages and their order, and a control's id in its labelable over its lifetime.
import { flushSync } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import {
	LabelableControlId,
	type LabelableControlIdProps,
	LabelableStore,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";

const roots: (() => void)[] = [];
afterEach(() => {
	roots.splice(0).forEach((cleanup) => cleanup());
});

describe("LabelableStore: control id", () => {
	it("starts with its default id", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		expect(store.isNull).toBe(false);
		expect(store.controlId).toBe("scope");
		expect(store.labelId).toBeUndefined();
		expect(store.messageIds).toEqual([]);
	});

	it("selects a registered id, keeping the current selection while it stays registered", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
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
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const a = Symbol("a");
		store.registerControlId(a, "id-a");
		store.registerControlId(a, "id-a2");
		expect(store.controlId).toBe("id-a2");
	});

	it("falls back to the first registration in order", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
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
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		store.registerControlId(Symbol(), null);
		expect(store.controlId).toBeNull();
	});

	it("keeps the last selection once nothing is registered", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const a = Symbol("a");
		store.registerControlId(a, "id-a");
		store.registerControlId(a, undefined);
		expect(store.controlId).toBe("id-a");
	});

	it("resets to the default id only when nothing is registered", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const a = Symbol("a");
		store.registerControlId(a, "id-a");
		store.resetControlId();
		expect(store.controlId).toBe("id-a");
		store.registerControlId(a, undefined);
		store.resetControlId();
		expect(store.controlId).toBe("scope");
	});
});

describe("LabelableStore: label and messages", () => {
	it("keeps the newest label's id; a stale release is ignored", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const releaseA = store.registerLabelId({}, "label-a");
		expect(store.labelId).toBe("label-a");
		const releaseB = store.registerLabelId({}, "label-b");
		releaseA();
		expect(store.labelId).toBe("label-b");
		releaseB();
		expect(store.labelId).toBeUndefined();
	});

	it("adds and removes message ids", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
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
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		expect(store.describedBy(undefined)).toBeUndefined();
		expect(store.describedBy("")).toBeUndefined();
		expect(NULL_LABELABLE.describedBy("")).toBeUndefined();
		expect(NULL_LABELABLE.describedBy("ext")).toBe("ext");
	});

	it("re-derives describedBy as message ids change", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const seen: (string | undefined)[] = [];
		roots.push(
			$effect.root(() => {
				$effect(() => {
					seen.push(store.describedBy(undefined));
				});
			}),
		);
		flushSync();
		const remove = store.addMessageId("desc");
		flushSync();
		remove();
		flushSync();
		expect(seen).toEqual([undefined, "desc", undefined]);
	});
});

type MutableIdProps = {
	-readonly [K in keyof LabelableControlIdProps]: LabelableControlIdProps[K];
};

function createIdProps(initial: Partial<MutableIdProps> = {}) {
	const props = $state<MutableIdProps>({ id: undefined, enabled: undefined, ...initial });
	return props;
}

function connect(controlId: LabelableControlId) {
	const cleanup = $effect.root(() => controlId.connect());
	roots.push(cleanup);
	flushSync();
	return cleanup;
}

describe("LabelableControlId", () => {
	it("renders the scope's id before registering, then its own", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const controlId = new LabelableControlId(() => createIdProps({ id: "own" }), {
			labelable: store,
			defaultId: "control",
		});
		// As server-rendered: the label's `for` and the control's `id` agree.
		expect(controlId.value).toBe("scope");
		connect(controlId);
		expect(store.controlId).toBe("own");
		expect(controlId.value).toBe("own");
	});

	it("uses its own id, else its default id, outside a labelable scope", () => {
		const props = createIdProps({ id: "own" });
		const controlId = new LabelableControlId(() => props, {
			labelable: NULL_LABELABLE,
			defaultId: "control",
		});
		connect(controlId);
		expect(controlId.value).toBe("own");
		props.id = undefined;
		flushSync();
		expect(controlId.value).toBe("control");
	});

	it("ignores the scope's id when disabled", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const props = createIdProps({ enabled: false });
		const controlId = new LabelableControlId(() => props, {
			labelable: store,
			defaultId: "control",
		});
		expect(controlId.value).toBe("control");
		props.id = "own";
		expect(controlId.value).toBe("own");
		connect(controlId);
		expect(store.controlId).toBe("scope");
	});

	it("follows id changes, and registers its default id once the explicit id is removed", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const props = createIdProps({ id: "own" });
		const controlId = new LabelableControlId(() => props, {
			labelable: store,
			defaultId: "control",
		});
		connect(controlId);
		props.id = "renamed";
		flushSync();
		expect(store.controlId).toBe("renamed");
		props.id = undefined;
		flushSync();
		expect(store.controlId).toBe("control");
		expect(controlId.value).toBe("control");
	});

	it("an id-less control resets the scope to its default id", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const outgoing = new LabelableControlId(() => createIdProps({ id: "old" }), {
			labelable: store,
			defaultId: "c1",
		});
		const release = connect(outgoing);
		expect(store.controlId).toBe("old");
		release();
		// Nothing registered: the stale selection stays until a replacement resets it.
		expect(store.controlId).toBe("old");

		const replacement = new LabelableControlId(() => createIdProps(), {
			labelable: store,
			defaultId: "c2",
		});
		connect(replacement);
		expect(store.controlId).toBe("scope");
		expect(replacement.value).toBe("scope");
	});

	it("unregisters when disabled and when destroyed", () => {
		const store = new LabelableStore({ defaultId: "scope", parent: NULL_LABELABLE });
		const props = createIdProps({ id: "own" });
		const other = new LabelableControlId(() => createIdProps({ id: "other" }), {
			labelable: store,
			defaultId: "c2",
		});
		const controlId = new LabelableControlId(() => props, { labelable: store, defaultId: "c1" });
		connect(controlId);
		connect(other);
		expect(store.controlId).toBe("own");

		props.enabled = false;
		flushSync();
		expect(store.controlId).toBe("other");

		props.enabled = true;
		flushSync();
		// `other` is still registered, so the selection stays.
		expect(store.controlId).toBe("other");

		roots.splice(1).forEach((cleanup) => cleanup());
		expect(store.controlId).toBe("own");
	});
});
