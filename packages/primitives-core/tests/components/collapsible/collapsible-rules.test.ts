// Collapsible's panel size rules: merging sizes, the phase an open or a close moves to, what a
// measured size is published for, when a motion can run, and a trigger's state.
import { describe, expect, it } from "vitest";

import {
	AUTO_DIMENSIONS,
	collapsibleTriggerState,
	hasSize,
	inMotion,
	isAuto,
	mergeSize,
	publishesSize,
	sizePhaseStep,
} from "../../../src/components/collapsible/collapsible-rules.js";
import type { PanelSizePhase } from "../../../src/components/collapsible/collapsible-types.js";

const size = { height: 40, width: 100 };
const phase = (open: boolean, changes: Partial<PanelSizePhase> = {}): PanelSizePhase => ({
	open,
	size: AUTO_DIMENSIONS,
	waiting: false,
	shows: null,
	finishes: false,
	...changes,
});

describe("hasSize and isAuto", () => {
	it("tells a size with an axis above 0 from an empty one and from auto", () => {
		expect(hasSize(size)).toBe(true);
		expect(hasSize({ height: 0, width: 0 })).toBe(false);
		expect(hasSize({ height: 1 })).toBe(true);
		expect(isAuto(AUTO_DIMENSIONS)).toBe(true);
		expect(isAuto({ height: 0, width: undefined })).toBe(false);
	});
});

describe("mergeSize", () => {
	it("replaces the axes a measurement has, and returns the kept size when nothing changes", () => {
		expect(mergeSize(size, { height: 10 })).toEqual({ height: 10, width: 100 });
		expect(mergeSize(size, { height: 40 })).toBe(size);
		expect(mergeSize(size, {})).toBe(size);
	});
});

describe("sizePhaseStep", () => {
	it("returns the committed phase itself while open is unchanged", () => {
		const committed = phase(true, { size });
		expect(sizePhaseStep(committed, true, size, false)).toBe(committed);
	});

	it("only flips open on a platform that measures at once", () => {
		expect(sizePhaseStep(phase(false), true, size, true)).toEqual(phase(true));
	});

	it("opens from a kept size, or waits for one while showing starting", () => {
		expect(sizePhaseStep(phase(false), true, size, false)).toEqual(phase(true, { size }));
		expect(sizePhaseStep(phase(false), true, AUTO_DIMENSIONS, false)).toEqual(
			phase(true, { waiting: true, shows: "starting" }),
		);
	});

	it("closes from a kept size, or waits showing idle, and finishes a close of an open never shown", () => {
		expect(sizePhaseStep(phase(true), false, size, false)).toEqual(phase(false, { size }));
		expect(sizePhaseStep(phase(true, { size }), false, AUTO_DIMENSIONS, false)).toEqual(
			phase(false, { size, waiting: true, shows: "idle" }),
		);
		expect(sizePhaseStep(phase(true, { waiting: true }), false, size, false)).toEqual(
			phase(false, { shows: "starting", finishes: true }),
		);
	});
});

describe("publishesSize", () => {
	it("publishes an open until it settled at auto, and a close until ending owns the size", () => {
		expect(publishesSize(true, true, "starting", AUTO_DIMENSIONS)).toBe(true);
		expect(publishesSize(true, true, "idle", size)).toBe(true);
		expect(publishesSize(true, true, "idle", AUTO_DIMENSIONS)).toBe(false);
		expect(publishesSize(false, true, "idle", size)).toBe(true);
		expect(publishesSize(false, true, "ending", size)).toBe(false);
		expect(publishesSize(false, true, "ending", AUTO_DIMENSIONS)).toBe(true);
		expect(publishesSize(false, false, "idle", AUTO_DIMENSIONS)).toBe(false);
	});
});

describe("inMotion", () => {
	it("is in motion past an open's starting frame until it settles, and while a close ends", () => {
		expect(inMotion(true, true, "starting", size, false)).toBe(false);
		expect(inMotion(true, true, "idle", size, false)).toBe(true);
		expect(inMotion(true, true, "idle", AUTO_DIMENSIONS, false)).toBe(false);
		expect(inMotion(false, true, "ending", size, false)).toBe(true);
		expect(inMotion(false, true, "idle", size, false)).toBe(false);
		expect(inMotion(true, true, "idle", size, true)).toBe(false);
	});
});

describe("collapsibleTriggerState", () => {
	it("adds the trigger's own disabled, and keeps the state itself when it matches", () => {
		const state = { open: false, disabled: false, transitionStatus: undefined };
		expect(collapsibleTriggerState(state, true)).toEqual({ ...state, disabled: true });
		expect(collapsibleTriggerState(state, false)).toBe(state);
	});
});
