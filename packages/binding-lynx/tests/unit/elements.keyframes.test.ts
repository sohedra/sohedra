import { describe, expect, it } from "@rstest/core";

import { lynxKeyframes } from "../../src/shared/elements/keyframes.ts";
import type { Keyframe } from "../../src/shared/elements/keyframes.ts";

describe("Keyframes", () => {
	it("get Lynx's style names, and are spread between those with an offset", () => {
		const keyframes: Keyframe[] = [
			{ marginLeft: "0px", easing: "ease-in", "--tone": 1 },
			{ opacity: 0.5 },
			{ opacity: 0.6, offset: 0.5 },
			{ "margin-left": "9px" },
		];

		expect(lynxKeyframes(keyframes)).toEqual({
			"0%": { "margin-left": "0px", "animation-timing-function": "ease-in", "--tone": 1 },
			"25%": { opacity: 0.5 },
			"50%": { opacity: 0.6 },
			"100%": { "margin-left": "9px" },
		});
	});

	it("are spread evenly without offsets, and those with the same one are one", () => {
		const five = Array.from({ length: 5 }, () => ({ opacity: 1 }));
		expect(Object.keys(lynxKeyframes(five))).toEqual(["0%", "25%", "50%", "75%", "100%"]);

		const same: Keyframe[] = [
			{ opacity: 0 },
			{ opacity: 1, offset: 0 },
			{ color: "red", offset: 0 },
			{},
		];
		expect(lynxKeyframes(same)["0%"]).toEqual({ opacity: 1, color: "red" });
	});

	it.each<[Keyframe[]]>([[[]], [[{ opacity: 1 }]], [[{ offset: 1, opacity: 0 }, { opacity: 1 }]]])(
		"are refused when there are fewer than two: %j",
		(keyframes) => {
			expect(() => lynxKeyframes(keyframes)).toThrow("at least two keyframes");
		},
	);
});
