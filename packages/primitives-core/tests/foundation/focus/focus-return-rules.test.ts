// The focus rules as facts in and an outcome out: what a focus option chooses, the input that
// closed a popup, the closes that skip the return, the open and return targets, and when focus
// that moved elsewhere stays there.
import { describe, expect, it } from "vitest";

import {
	closeInputType,
	focusChoice,
	focusedBeforeOpen,
	focusMovedAway,
	initialFocusTarget,
	returnFocusTarget,
	returnsFocus,
	returnsToHistory,
	suppressesReturnFocus,
} from "../../../src/foundation/focus/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";

const target = { id: "target" };
const anchor = { id: "anchor" };
const previous = { id: "previous" };
const remembered = { id: "remembered" };

describe("focusChoice", () => {
	it("moves no focus for undefined or false, focuses an element, and defaults otherwise", () => {
		expect(focusChoice(undefined, null)).toBe(false);
		expect(focusChoice(false, null)).toBe(false);
		expect(focusChoice(true, null)).toBe(true);
		expect(focusChoice(null, null)).toBe(true);
		expect(focusChoice({ notAnElement: true }, null)).toBe(true);
		expect(focusChoice(target, target)).toBe(target);
	});
});

describe("closeInputType", () => {
	it("takes a key as the keyboard, and a focus move as the last input or the keyboard", () => {
		expect(closeInputType({ kind: "keyboard", lastInteractionType: "mouse" })).toBe("keyboard");
		expect(closeInputType({ kind: "focus", lastInteractionType: "touch" })).toBe("touch");
		expect(closeInputType({ kind: "focus", lastInteractionType: "" })).toBe("keyboard");
	});

	it("takes a pointer's type, a virtual press as the keyboard, else the last input or the mouse", () => {
		const pointer = { kind: "pointer" as const, lastInteractionType: "touch" as const };
		expect(closeInputType({ ...pointer, pointerType: "pen" })).toBe("pen");
		expect(closeInputType({ ...pointer, pointerType: "", virtualClick: true })).toBe("keyboard");
		expect(closeInputType({ ...pointer, pointerType: "", virtualClick: false })).toBe("touch");
		expect(
			closeInputType({
				kind: "pointer",
				pointerType: "",
				virtualClick: false,
				lastInteractionType: "",
			}),
		).toBe("mouse");
	});

	it("takes a touch event as touch, a mouse event's last input or its click count", () => {
		expect(closeInputType({ kind: "touch", lastInteractionType: "mouse" })).toBe("touch");
		expect(closeInputType({ kind: "mouse", clickCount: 1, lastInteractionType: "pen" })).toBe(
			"pen",
		);
		expect(closeInputType({ kind: "mouse", clickCount: 0, lastInteractionType: "" })).toBe(
			"keyboard",
		);
		expect(closeInputType({ kind: "mouse", clickCount: 1, lastInteractionType: "" })).toBe("mouse");
		expect(closeInputType({ kind: "other", lastInteractionType: "mouse" })).toBe("");
	});
});

describe("suppressesReturnFocus", () => {
	const facts = {
		suppressed: false,
		reason: REASONS.triggerPress as string,
		fromFocusGuard: false,
		pointerLeft: false,
		nested: false,
		virtualPress: false,
		preventScrollSupported: () => true,
	};

	it("suppresses after a focus guard's focus-out and a hover-out", () => {
		expect(
			suppressesReturnFocus({ ...facts, reason: REASONS.focusOut, fromFocusGuard: true }),
		).toBe(true);
		expect(suppressesReturnFocus({ ...facts, reason: REASONS.focusOut })).toBe(false);
		expect(
			suppressesReturnFocus({ ...facts, reason: REASONS.triggerHover, pointerLeft: true }),
		).toBe(true);
		expect(suppressesReturnFocus({ ...facts, reason: REASONS.triggerHover })).toBe(false);
	});

	it("keeps an earlier suppression for other changes", () => {
		expect(suppressesReturnFocus({ ...facts, suppressed: true })).toBe(true);
		expect(suppressesReturnFocus({ ...facts, reason: REASONS.escapeKey })).toBe(false);
	});

	it("returns after an outside press only where focusing can't scroll, unless nested or virtual", () => {
		const outside = { ...facts, suppressed: true, reason: REASONS.outsidePress as string };
		expect(suppressesReturnFocus(outside)).toBe(false);
		expect(suppressesReturnFocus({ ...outside, preventScrollSupported: () => false })).toBe(true);
		expect(
			suppressesReturnFocus({ ...outside, nested: true, preventScrollSupported: () => false }),
		).toBe(false);
		expect(
			suppressesReturnFocus({
				...outside,
				virtualPress: true,
				preventScrollSupported: () => false,
			}),
		).toBe(false);
	});

	it("tests focusing only for an outside press that is neither nested nor virtual", () => {
		let tested = 0;
		const preventScrollSupported = () => {
			tested += 1;
			return true;
		};
		suppressesReturnFocus({ ...facts, preventScrollSupported });
		suppressesReturnFocus({
			...facts,
			reason: REASONS.outsidePress,
			nested: true,
			preventScrollSupported,
		});
		expect(tested).toBe(0);
		suppressesReturnFocus({ ...facts, reason: REASONS.outsidePress, preventScrollSupported });
		expect(tested).toBe(1);
	});
});

describe("focusedBeforeOpen", () => {
	it("remembers the anchor for a user's open that left nothing focused", () => {
		expect(focusedBeforeOpen({ programmatic: false, anchor, focused: null })).toBe(anchor);
		expect(focusedBeforeOpen({ programmatic: false, anchor, focused: previous })).toBe(previous);
		expect(focusedBeforeOpen({ programmatic: true, anchor, focused: null })).toBe(null);
		expect(focusedBeforeOpen({ programmatic: false, anchor: null, focused: null })).toBe(null);
	});
});

describe("initialFocusTarget", () => {
	const fallback = () => previous;
	const facts = { choice: true, focusedInside: false, newerRequest: false, fallback } as const;

	it("focuses the chosen element, else the fallback", () => {
		expect(initialFocusTarget({ ...facts, choice: target })).toBe(target);
		expect(initialFocusTarget(facts)).toBe(previous);
	});

	it("leaves focus when nothing is chosen, focus is inside, or a newer request came", () => {
		expect(initialFocusTarget({ ...facts, choice: false })).toBe(null);
		expect(initialFocusTarget({ ...facts, focusedInside: true })).toBe(null);
		expect(initialFocusTarget({ ...facts, choice: target, newerRequest: true })).toBe(null);
	});
});

describe("returnFocusTarget", () => {
	const facts = {
		choice: true,
		preferPrevious: false,
		anchor,
		previous,
		history: () => remembered,
	} as const;

	it("returns to the chosen element, or nowhere", () => {
		expect(returnFocusTarget({ ...facts, choice: target })).toBe(target);
		expect(returnFocusTarget({ ...facts, choice: false })).toBe(null);
	});

	it("prefers the anchor, or the element focused before a programmatic open", () => {
		expect(returnFocusTarget(facts)).toBe(anchor);
		expect(returnFocusTarget({ ...facts, anchor: null })).toBe(previous);
		expect(returnFocusTarget({ ...facts, preferPrevious: true })).toBe(previous);
		expect(returnFocusTarget({ ...facts, preferPrevious: true, previous: null })).toBe(anchor);
	});

	it("falls back to the history, else nowhere", () => {
		expect(returnFocusTarget({ ...facts, anchor: null, previous: null })).toBe(remembered);
		expect(returnFocusTarget({ ...facts, anchor: null, previous: null, history: () => null })).toBe(
			null,
		);
	});
});

describe("returnsFocus", () => {
	const facts = {
		cancelled: false,
		suppressed: false,
		explicit: false,
		onTarget: false,
		onBody: false,
		inside: true,
	};

	it("returns while focus is lost or inside the popup", () => {
		expect(returnsFocus(facts)).toBe(true);
		expect(returnsFocus({ ...facts, inside: false, onBody: true })).toBe(true);
	});

	it("leaves focus that moved elsewhere, unless the target is explicit or already focused", () => {
		const away = { ...facts, inside: false };
		expect(focusMovedAway(away)).toBe(true);
		expect(returnsFocus(away)).toBe(false);
		expect(returnsFocus({ ...away, explicit: true })).toBe(true);
		expect(returnsFocus({ ...away, onTarget: true })).toBe(true);
	});

	it("returns nothing when cancelled or suppressed", () => {
		expect(returnsFocus({ ...facts, cancelled: true })).toBe(false);
		expect(returnsFocus({ ...facts, suppressed: true, explicit: true })).toBe(false);
	});
});

describe("returnsToHistory", () => {
	const facts = { targetTookFocus: false, targetVisible: false, onBody: true, inside: false };

	it("goes on when a hidden target took no focus and focus is lost or still inside", () => {
		expect(returnsToHistory(facts)).toBe(true);
		expect(returnsToHistory({ ...facts, onBody: false, inside: true })).toBe(true);
	});

	it("stays when the target took focus, is visible, or focus moved on", () => {
		expect(returnsToHistory({ ...facts, targetTookFocus: true })).toBe(false);
		expect(returnsToHistory({ ...facts, targetVisible: true })).toBe(false);
		expect(returnsToHistory({ ...facts, onBody: false })).toBe(false);
	});
});
