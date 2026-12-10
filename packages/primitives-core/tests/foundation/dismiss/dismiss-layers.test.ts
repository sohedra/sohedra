// Popups that stack without nesting in one tree: each opening takes a layer above the popups open
// before it, an Escape that reaches the page closes only the highest layer, and a press inside a
// popup opened later is that popup's.
import { describe, expect, it } from "vitest";

import {
	DismissInteraction,
	type DismissInteractionProps,
	type OutsidePress,
} from "../../../src/foundation/dismiss/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import type { PopupView } from "../../../src/foundation/popup/index.js";
import { PopupTriggerMap } from "../../../src/foundation/popup/popup-trigger-map.js";
import { createFakePlatform, fakeElement, type FakeTypes } from "../../kit/kit-fake-platform.js";
import { popupNode } from "../../kit/kit-popup-tree.js";

/** An element in no popup. */
const OUTSIDE = fakeElement("outside");

/** An element inside `layer`'s popup. */
function inside(layer: { view: Pick<PopupView<FakeTypes>, "positionerElement"> }) {
	return fakeElement("inside", layer.view.positionerElement as ReturnType<typeof fakeElement>);
}

/** One popup's dismissal, open, with the reasons it closed for. */
function popup(
	options: DismissInteractionProps = {},
	tree: PopupTree | null = null,
	nodeId = "popup",
	escapeBubbles = false,
) {
	const view: { open: boolean } & Pick<
		PopupView<FakeTypes>,
		| "tree"
		| "nodeId"
		| "platform"
		| "dismissBubbles"
		| "positionerElement"
		| "anchorElement"
		| "triggers"
	> = {
		open: true,
		tree,
		nodeId,
		platform: createFakePlatform(),
		dismissBubbles: { escapeKey: escapeBubbles, outsidePress: true },
		positionerElement: fakeElement(`${nodeId}-positioner`),
		anchorElement: null,
		triggers: new PopupTriggerMap(),
	};
	const reasons: string[] = [];
	const dismiss = new DismissInteraction<FakeTypes>(() => options, {
		popup: view,
		close: (details) => reasons.push(details.reason),
	});
	return { dismiss, view, reasons };
}

/** A new platform event: claims are made per event. */
function event(): never {
	return {} as never;
}

/** A press outside the popup that reads it, with a pointer behind it. */
function outside(
	pressEvent: unknown,
	fields: Partial<OutsidePress<FakeTypes>> = {},
): OutsidePress<FakeTypes> {
	return {
		event: pressEvent as never,
		eventType: undefined,
		target: OUTSIDE,
		pressBacked: true,
		ignored: false,
		...fields,
	};
}

/** Each popup claims `key` the way its platform listener does, before any of them answers. */
function claimEscape(key: never, ...popups: { dismiss: DismissInteraction<FakeTypes> }[]) {
	for (const { dismiss } of popups) {
		dismiss.claimEscape(key);
	}
}

describe("DismissInteraction layers", () => {
	describe("an Escape that reaches the page", () => {
		it("closes only the popup opened last", () => {
			const older = popup();
			const newer = popup();
			older.dismiss.opened();
			newer.dismiss.opened();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.pageEscape(key)).toBeNull();
			expect(newer.dismiss.pageEscape(key)).not.toBeNull();
			expect([older.reasons, newer.reasons]).toEqual([[], ["escape-key"]]);
		});

		it("closes the popup underneath once the one above it closed", () => {
			const older = popup();
			const newer = popup();
			older.dismiss.opened();
			newer.dismiss.opened();
			newer.view.open = false;
			newer.dismiss.reset();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.pageEscape(key)).not.toBeNull();
			expect(older.reasons).toEqual(["escape-key"]);
		});

		it("is left by a popup that doesn't dismiss to the popup under it", () => {
			const older = popup();
			const newer = popup({ enabled: false });
			older.dismiss.opened();
			newer.dismiss.opened();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.pageEscape(key)).not.toBeNull();
		});

		it("reaches an open child that took its layer before its parent", () => {
			const tree = new PopupTree();
			const parent = popup({}, tree, "parent");
			const child = popup({}, tree, "child");
			tree.addNode(popupNode("parent", null, true));
			tree.addNode(popupNode("child", "parent", true));
			// Both opened in one update, the child's watch first.
			child.dismiss.opened();
			parent.dismiss.opened();
			const key = event();
			claimEscape(key, parent, child);

			expect(parent.dismiss.pageEscape(key)).toBeNull();
			expect(child.dismiss.pageEscape(key)).not.toBeNull();
			expect([parent.reasons, child.reasons]).toEqual([[], ["escape-key"]]);
		});

		it("closes the popup underneath too when the one above lets Escape bubble", () => {
			const older = popup();
			const newer = popup({}, null, "popup", true);
			older.dismiss.opened();
			newer.dismiss.opened();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.pageEscape(key)).not.toBeNull();
			expect(newer.dismiss.pageEscape(key)).not.toBeNull();
			expect([older.reasons, newer.reasons]).toEqual([["escape-key"], ["escape-key"]]);
		});

		it("closes down to the first popup that doesn't let Escape bubble", () => {
			const bottom = popup();
			const middle = popup();
			const top = popup({}, null, "popup", true);
			bottom.dismiss.opened();
			middle.dismiss.opened();
			top.dismiss.opened();
			const key = event();
			claimEscape(key, bottom, middle, top);

			expect(bottom.dismiss.pageEscape(key)).toBeNull();
			expect(middle.dismiss.pageEscape(key)).not.toBeNull();
			expect(top.dismiss.pageEscape(key)).not.toBeNull();
			expect([bottom.reasons, middle.reasons, top.reasons]).toEqual([
				[],
				["escape-key"],
				["escape-key"],
			]);
		});

		it("doesn't limit an Escape on a popup's own element to the highest layer", () => {
			const older = popup();
			const newer = popup();
			older.dismiss.opened();
			newer.dismiss.opened();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.escape(key)).not.toBeNull();
			expect(older.reasons).toEqual(["escape-key"]);
		});
	});

	describe.each([
		{ order: "later", targetOpensLast: true, closes: [] },
		{ order: "earlier", targetOpensLast: false, closes: ["outside-press"] },
	])("a press inside a popup opened $order", ({ targetOpensLast, closes }) => {
		/** The other popup and the popup pressed, opened in the case's order. */
		function stack(outsidePressEvent: DismissInteractionProps["outsidePressEvent"]) {
			const other = popup({ outsidePressEvent });
			const target = popup({ outsidePressEvent });
			const [first, second] = targetOpensLast ? [other, target] : [target, other];
			first.dismiss.opened();
			second.dismiss.opened();
			/** The press event passes through the target on its way: each platform listener claims it. */
			const through = () => {
				const pressEvent = event();
				const landing = inside(target);
				target.dismiss.claimPress(pressEvent, landing);
				other.dismiss.claimPress(pressEvent, landing);
				return pressEvent;
			};
			return { other, target, through };
		}

		it.each([
			{
				name: "an intentional click",
				mode: "intentional" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.pressSeen({ button: 0, pointerType: "mouse" });
					other.dismiss.press(outside(through(), { eventType: "click" }));
				},
			},
			{
				name: "a sloppy pointer press",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.pressSeen({ button: 0, pointerType: "mouse" });
					other.dismiss.pointerPress(outside(through()), false);
				},
			},
			{
				name: "a sloppy mouse press",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.press(outside(through(), { eventType: "mousedown" }));
				},
			},
			{
				name: "a sloppy touch that ends after a move",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.touchSeen();
					other.dismiss.touchStart({ x: 0, y: 0 }, OUTSIDE);
					other.dismiss.touchMove({ x: 6, y: 0 }, outside(through()));
					other.dismiss.touchEnd(outside(through()));
				},
			},
			{
				name: "a sloppy touch that moves far",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.touchSeen();
					other.dismiss.touchStart({ x: 0, y: 0 }, OUTSIDE);
					other.dismiss.touchMove({ x: 12, y: 0 }, outside(through()));
				},
			},
			{
				name: "a whole press",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.wholePress(outside(through()), "touch");
				},
			},
		])("follows the opening order for $name", ({ mode, press }) => {
			const layers = stack(mode);
			press(layers);
			expect(layers.other.reasons).toEqual(closes);
			expect(layers.target.reasons).toEqual([]);
		});
	});

	it("claims no press for a closed popup", () => {
		const older = popup({ outsidePressEvent: "intentional" });
		const newer = popup();
		older.dismiss.opened();
		newer.dismiss.opened();
		newer.view.open = false;
		const pressEvent = event();
		newer.dismiss.claimPress(pressEvent, inside(newer));
		older.dismiss.press(outside(pressEvent, { eventType: "click", pressBacked: false }));
		expect(older.reasons).toEqual(["outside-press"]);
	});
});
