// Tooltip's rules as facts in and an outcome out: the instant type, the Positioner's instant and
// pointer input, a hoverable popup, when the Root's interactions run, and a group's delays.
import { describe, expect, it } from "vitest";

import {
	groupCloseDelay,
	groupOpenDelay,
	isTooltipPopupHoverable,
	tooltipInstantType,
	tooltipInteractionsActive,
	tooltipPositionerIgnoresPointer,
	tooltipPositionerInstant,
} from "../../../src/components/tooltip/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";

describe("tooltipInstantType", () => {
	it("is `delay` while opening in the instant phase or closing for a sibling", () => {
		expect(tooltipInstantType(false, REASONS.triggerHover, true, undefined)).toBe("delay");
		expect(tooltipInstantType(true, REASONS.none, false, "focus")).toBe("delay");
	});

	it("is the stored type when a tooltip shows it, else none", () => {
		expect(tooltipInstantType(false, REASONS.triggerFocus, false, "focus")).toBe("focus");
		expect(tooltipInstantType(true, REASONS.escapeKey, false, "dismiss")).toBe("dismiss");
		expect(tooltipInstantType(true, REASONS.escapeKey, true, "dismiss")).toBe("dismiss");
		expect(tooltipInstantType(false, REASONS.triggerPress, false, "click")).toBe(undefined);
	});
});

describe("the Positioner", () => {
	it("is `tracking-cursor` while it follows the cursor, else the popup's type", () => {
		expect(tooltipPositionerInstant("x", "focus")).toBe("tracking-cursor");
		expect(tooltipPositionerInstant("none", "focus")).toBe("focus");
	});

	it("lets pointer input through while closed, on both axes, or when not hoverable", () => {
		expect(tooltipPositionerIgnoresPointer(false, "none", false)).toBe(true);
		expect(tooltipPositionerIgnoresPointer(true, "both", false)).toBe(true);
		expect(tooltipPositionerIgnoresPointer(true, "none", true)).toBe(true);
		expect(tooltipPositionerIgnoresPointer(true, "x", false)).toBe(false);
	});
});

describe("isTooltipPopupHoverable", () => {
	it("is hoverable unless disabled for it or following the cursor on both axes", () => {
		expect(isTooltipPopupHoverable(false, "none")).toBe(true);
		expect(isTooltipPopupHoverable(false, "y")).toBe(true);
		expect(isTooltipPopupHoverable(true, "none")).toBe(false);
		expect(isTooltipPopupHoverable(false, "both")).toBe(false);
	});
});

describe("tooltipInteractionsActive", () => {
	it("runs while open or mounted, and before opening for an enabled cursor follower", () => {
		expect(tooltipInteractionsActive(true, false, false, "none")).toBe(true);
		expect(tooltipInteractionsActive(false, true, false, "none")).toBe(true);
		expect(tooltipInteractionsActive(false, false, false, "x")).toBe(true);
		expect(tooltipInteractionsActive(false, false, true, "x")).toBe(false);
		expect(tooltipInteractionsActive(false, false, false, "none")).toBe(false);
	});
});

describe("a delay group's delays", () => {
	it("opens without delay while the group is active, else by the trigger, the Provider, the default", () => {
		expect(groupOpenDelay(true, 100, 200, 600)).toBe(0);
		expect(groupOpenDelay(false, 100, 200, 600)).toBe(100);
		expect(groupOpenDelay(false, undefined, 200, 600)).toBe(200);
		expect(groupOpenDelay(false, undefined, undefined, 600)).toBe(600);
	});

	it("closes after the trigger's delay, else the Provider's, else at once", () => {
		expect(groupCloseDelay(10, 50)).toBe(10);
		expect(groupCloseDelay(undefined, 50)).toBe(50);
		expect(groupCloseDelay(undefined, undefined)).toBe(0);
	});
});
