import { describe, expect, it } from "@rstest/core";

import {
	ExclusiveGesture,
	gesturesIn,
	LongPressGesture,
	PanGesture,
	RaceGesture,
	SimultaneousGesture,
	TapGesture,
} from "../../src/shared/elements/gestures.ts";
import type { Gesture, GestureJson } from "../../src/shared/elements/gestures.ts";

function crossed(gesture: Gesture): readonly GestureJson[] {
	return gesturesIn(JSON.parse(JSON.stringify(gesture)));
}

/** The gestures of a composition, each by its name with those it names. */
function related(
	gesture: Gesture,
	named: Readonly<Record<string, Gesture>>,
): Record<string, object> {
	const names = new Map<number, string>();
	for (const [name, each] of Object.entries(named)) {
		names.set(crossed(each)[0]?.id ?? 0, name);
	}
	const of = (ids: readonly number[]): string => ids.map((id) => names.get(id)).join(" ");
	const relations: Record<string, object> = {};
	for (const { id, waitFor, simultaneousWith } of crossed(gesture)) {
		relations[names.get(id) ?? id] = { waitFor: of(waitFor), with: of(simultaneousWith) };
	}
	return relations;
}

describe("A composition", () => {
	const pan = new PanGesture();
	const tap = new TapGesture();
	const press = new LongPressGesture();
	const named = { pan, tap, press };

	it("of a race relates nothing", () => {
		expect(related(new RaceGesture(pan, tap), named)).toEqual({
			pan: { waitFor: "", with: "" },
			tap: { waitFor: "", with: "" },
		});
	});

	it("that is exclusive has each wait for all before it", () => {
		expect(related(new ExclusiveGesture(pan, press, tap), named)).toEqual({
			pan: { waitFor: "", with: "" },
			press: { waitFor: "pan", with: "" },
			tap: { waitFor: "pan press", with: "" },
		});
	});

	it("in one that is exclusive waits for what is before it", () => {
		const inner = new SimultaneousGesture(press, tap);
		expect(related(new ExclusiveGesture(pan, inner), named)).toEqual({
			pan: { waitFor: "", with: "" },
			press: { waitFor: "pan", with: "tap" },
			tap: { waitFor: "pan", with: "press" },
		});
	});

	it("in another one has the relations of both", () => {
		const inner = new ExclusiveGesture(press, tap);
		expect(related(new SimultaneousGesture(pan, inner), named)).toEqual({
			pan: { waitFor: "", with: "press tap" },
			press: { waitFor: "", with: "pan" },
			tap: { waitFor: "press", with: "pan" },
		});
	});

	it("leaves its gestures as they were", () => {
		crossed(new SimultaneousGesture(pan, tap));
		expect(related(pan, named)).toEqual({ pan: { waitFor: "", with: "" } });
	});

	it("takes one gesture of a kind", () => {
		expect(() => new RaceGesture(tap, new ExclusiveGesture(pan, new PanGesture()))).toThrow(
			"Two PanGestures are on one element",
		);
	});
});
