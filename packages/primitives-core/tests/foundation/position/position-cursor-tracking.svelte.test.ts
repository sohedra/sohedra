// CursorTracking: which pointer positions become the reference of a popup that follows the
// pointer. A reference is an opaque object here.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { CursorTracking } from "../../../src/foundation/position/position-cursor-tracking.svelte.js";
import type { CursorTrackingAxis } from "../../../src/foundation/position/position-types.js";
import { root } from "../../kit/kit-effects.svelte.js";

/** A popup's cursor tracking, with its open state and element, and the references it set. */
function setup(initial: { enabled?: boolean; axis?: CursorTrackingAxis } = {}) {
	const state = $state({
		open: false,
		floatingElement: null as object | null,
		enabled: initial.enabled ?? true,
		axis: initial.axis ?? ("both" as CursorTrackingAxis),
	});
	const references: (object | null)[] = [];
	const cursor = new CursorTracking(() => ({ enabled: state.enabled, axis: state.axis }), {
		popup: {
			get open() {
				return state.open;
			},
			get positionerElement() {
				return state.floatingElement;
			},
		},
		setReference(reference) {
			references.push(reference);
		},
	});
	root(() => cursor.connect());
	flushSync();
	return { state, cursor, references };
}

/** A position the platform measured, and the reference it builds from it. */
const at = (name: string) => {
	const reference = { name };
	return { reference, make: () => reference };
};

describe("CursorTracking", () => {
	it("takes the pointer's position over a trigger while closed", () => {
		const { cursor, references } = setup();
		const point = at("trigger");

		cursor.overTrigger(point.make, false);

		expect(references).toEqual([point.reference]);
	});

	it("takes nothing while disabled, and doesn't record the pointer's type", () => {
		const { cursor, references } = setup({ enabled: false });

		cursor.pointerSeen("mouse");
		cursor.overTrigger(at("trigger").make, false);

		expect(references).toEqual([]);
		expect(cursor.pointerType).toBe(undefined);
	});

	it("leaves an open popup that was opened without a pointer at its trigger", () => {
		const { state, cursor, references } = setup();
		state.open = true;

		cursor.overTrigger(at("trigger").make, true);
		cursor.overPage(at("page").make, true);

		expect(references).toEqual([]);
	});

	it("takes the pointer's position once the popup is closed, whatever opened it last", () => {
		const { state, cursor, references } = setup();
		// Opened without a pointer, then closed with that open event still on record.
		state.open = true;
		cursor.overTrigger(at("ignored").make, true);
		state.open = false;
		const point = at("trigger");

		cursor.overTrigger(point.make, true);

		expect(references).toEqual([point.reference]);
	});

	it("over a trigger of an open popup, takes the position only once the page isn't followed", () => {
		const { state, cursor, references } = setup();
		state.open = true;
		cursor.setFollowingPage(true);
		const rejoins = cursor.rejoins;

		cursor.overTrigger(at("ignored").make, false);
		expect(references).toEqual([]);
		expect(cursor.rejoins).toBe(rejoins);

		// The pointer entered the popup, then came back to the trigger.
		cursor.setFollowingPage(false);
		const back = at("back");
		cursor.overTrigger(back.make, false);
		expect(references).toEqual([back.reference]);
		expect(cursor.rejoins).toBe(rejoins + 1);
	});

	it("follows a mouse while the popup is still there, and touch only while it is open", () => {
		const { state, cursor } = setup();
		state.floatingElement = {};
		flushSync();

		cursor.pointerSeen("mouse");
		expect(cursor.followsPage).toBe(true);

		cursor.pointerSeen("touch");
		expect(cursor.followsPage).toBe(false);
		state.open = true;
		expect(cursor.followsPage).toBe(true);
	});

	it("stays off until the next opening when tracking turns off while open", () => {
		const { state, cursor, references } = setup();
		state.open = true;
		state.floatingElement = {};
		flushSync();

		state.enabled = false;
		flushSync();
		state.enabled = true;
		flushSync();
		cursor.overPage(at("blocked").make, false);
		expect(references).toEqual([]);

		// The popup went away: the next opening follows again.
		state.open = false;
		state.floatingElement = null;
		flushSync();
		const next = at("next");
		cursor.overTrigger(next.make, false);
		expect(references).toEqual([next.reference]);
	});

	it("gives the popup its anchor back on release", () => {
		const { cursor, references } = setup();

		cursor.release();

		expect(references).toEqual([null]);
	});

	it("reads the axis as it is when a reference is built", () => {
		const { state, cursor } = setup({ axis: "x" });
		expect(cursor.axis).toBe("x");
		state.axis = "y";
		expect(cursor.axis).toBe("y");
	});
});
