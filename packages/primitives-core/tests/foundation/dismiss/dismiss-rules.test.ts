// The dismiss rules as facts in and an outcome out: the bubbling answers, the press type per pointer, which outside press dismisses, which popup answers Escape in a tree, a click after an
// earlier press, a touch's moves, and the end of a press that began inside.
import { describe, expect, it } from "vitest";

import {
	focusStaysInPopupTree,
	hasBlockingChild,
	isIgnoredOutsidePress,
	isTrailingClick,
	landedInPopup,
	normalizeBubbles,
	pressEndOutcome,
	resolvePressType,
	touchMoveOutcome,
} from "../../../src/foundation/dismiss/dismiss-rules.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { PopupTriggerMap } from "../../../src/foundation/popup/popup-trigger-map.js";
import { createFakePlatform, fakeElement, type FakeTypes } from "../../kit/kit-fake-platform.js";
import { popupNode as node } from "../../kit/kit-popup-tree.js";

describe("normalizeBubbles", () => {
	it("normalizes bubbles", () => {
		expect(normalizeBubbles(undefined)).toEqual({ escapeKey: false, outsidePress: true });
		expect(normalizeBubbles(true)).toEqual({ escapeKey: true, outsidePress: true });
		expect(normalizeBubbles({ escapeKey: true })).toEqual({ escapeKey: true, outsidePress: true });
	});
});

describe("resolvePressType", () => {
	it("resolves the press type per pointer type", () => {
		const option = { mouse: "intentional" as const, touch: "sloppy" as const };
		expect(resolvePressType("mouse", option)).toBe("intentional");
		expect(resolvePressType("pen", option)).toBe("intentional");
		expect(resolvePressType("", option)).toBe("intentional");
		expect(resolvePressType("touch", option)).toBe("sloppy");
		expect(resolvePressType("touch", "intentional")).toBe("intentional");
	});
});

describe("isIgnoredOutsidePress", () => {
	it("dismisses intentional presses on click and sloppy ones on press", () => {
		expect(isIgnoredOutsidePress("click", "intentional")).toBe(false);
		// A press start: `mousedown`, or a native event core has no name for (web: `pointerdown`).
		expect(isIgnoredOutsidePress(undefined, "intentional")).toBe(true);
		expect(isIgnoredOutsidePress("mousedown", "intentional")).toBe(true);
		expect(isIgnoredOutsidePress("click", "sloppy")).toBe(true);
		expect(isIgnoredOutsidePress(undefined, "sloppy")).toBe(false);
		expect(isIgnoredOutsidePress("mousedown", "sloppy")).toBe(false);
	});
});

describe("hasBlockingChild", () => {
	it("lets only the innermost open popup handle Escape unless the child bubbles", () => {
		const tree = new PopupTree();
		tree.addNode(node("parent", null, true));
		tree.addNode(node("child", "parent", true));
		expect(hasBlockingChild(tree, "parent", "escapeKey")).toBe(true);
		expect(hasBlockingChild(tree, "child", "escapeKey")).toBe(false);
		const bubbling = new PopupTree();
		bubbling.addNode(node("parent", null, true));
		bubbling.addNode(node("child", "parent", true, true));
		expect(hasBlockingChild(bubbling, "parent", "escapeKey")).toBe(false);
	});

	it("ignores closed descendants", () => {
		const tree = new PopupTree();
		tree.addNode(node("parent", null, true));
		tree.addNode(node("child", "parent", false));
		expect(hasBlockingChild(tree, "parent", "escapeKey")).toBe(false);
	});

	it("finds an open blocking descendant below a closed child", () => {
		const tree = new PopupTree();
		tree.addNode(node("parent", null, true));
		tree.addNode(node("child", "parent", false));
		tree.addNode(node("grandchild", "child", true));
		expect(hasBlockingChild(tree, "parent", "escapeKey")).toBe(true);
	});

	it("ignores a blocking node in a sibling subtree", () => {
		const tree = new PopupTree();
		tree.addNode(node("root", null, true));
		tree.addNode(node("left", "root", true, true));
		tree.addNode(node("right", "root", true));
		expect(hasBlockingChild(tree, "left", "escapeKey")).toBe(false);
	});
});

describe("isTrailingClick", () => {
	it("counts a click as the tail of an earlier press only when no press was seen while open", () => {
		expect(isTrailingClick(true, false)).toBe(true);
		expect(isTrailingClick(true, true)).toBe(false);
		// A click with no press behind it is always its own press.
		expect(isTrailingClick(false, false)).toBe(false);
	});
});

describe("touchMoveOutcome", () => {
	it("lets a touch dismiss on its end once it moved, and at once when it moved far", () => {
		expect(touchMoveOutcome(10, 10, 14, 10)).toBe("none");
		expect(touchMoveOutcome(10, 10, 16, 10)).toBe("dismiss-on-end");
		expect(touchMoveOutcome(10, 10, 10, 20)).toBe("dismiss-on-end");
		expect(touchMoveOutcome(10, 10, 22, 10)).toBe("dismiss");
		// The distance, not one axis: 8 across and 8 down is more than 10 away.
		expect(touchMoveOutcome(10, 10, 18, 18)).toBe("dismiss");
	});
});

describe("pressEndOutcome", () => {
	it("decides what the end of a press that began inside means for the next click", () => {
		const end = { pressType: "intentional", canceled: false, startPrevented: false } as const;
		expect(pressEndOutcome({ ...end, endedInTree: true })).toBe("none");
		expect(pressEndOutcome({ ...end, endedInTree: false })).toBe("suppress-next");
		expect(pressEndOutcome({ ...end, startPrevented: true, endedInTree: false })).toBe(
			"suppress-immediate",
		);
		expect(pressEndOutcome({ ...end, canceled: true, endedInTree: false })).toBe("none");
		expect(
			pressEndOutcome({ ...end, canceled: true, startPrevented: true, endedInTree: false }),
		).toBe("suppress-immediate");
		expect(pressEndOutcome({ ...end, pressType: "sloppy", endedInTree: false })).toBe("none");
	});
});

describe("where an input landed", () => {
	const { contains } = createFakePlatform().tree;
	const page = fakeElement("page");
	const anchor = fakeElement("anchor", page);
	const positioner = fakeElement("positioner", page);
	const inPopup = fakeElement("item", positioner);
	const outside = fakeElement("outside", page);
	const trigger = fakeElement("other trigger", page);
	const childPositioner = fakeElement("child positioner", page);
	const inChild = fakeElement("child item", childPositioner);

	function popup() {
		const tree = new PopupTree<FakeTypes>();
		tree.addNode({ id: "popup", parentId: null, context: null });
		const child = node("child", "popup", true);
		tree.addNode({ ...child, context: { ...child.context!, positionerElement: childPositioner } });
		const triggers = new PopupTriggerMap<FakeTypes>();
		triggers.add("other", trigger);
		return {
			positionerElement: positioner,
			anchorElement: anchor,
			tree,
			nodeId: "popup",
			triggers,
		};
	}

	it("landedInPopup: in the popup's own subtree, not outside it or nowhere", () => {
		expect(landedInPopup(contains, popup(), inPopup)).toBe(true);
		expect(landedInPopup(contains, popup(), outside)).toBe(false);
		expect(landedInPopup(contains, popup(), null)).toBe(false);
	});

	it("focusStaysInPopupTree: the anchor, the popup, a trigger and a nested popup keep focus in", () => {
		expect(focusStaysInPopupTree(contains, popup(), anchor)).toBe(true);
		expect(focusStaysInPopupTree(contains, popup(), inPopup)).toBe(true);
		expect(focusStaysInPopupTree(contains, popup(), trigger)).toBe(true);
		expect(focusStaysInPopupTree(contains, popup(), inChild)).toBe(true);
		expect(focusStaysInPopupTree(contains, popup(), outside)).toBe(false);
		expect(focusStaysInPopupTree(contains, popup(), null)).toBe(false);
	});
});
