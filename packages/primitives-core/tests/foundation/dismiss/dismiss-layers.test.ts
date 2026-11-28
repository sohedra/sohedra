// Popups that stack without nesting in one tree, also from two copies of the library on a page:
// each opening takes a layer above the popups open before it, an Escape that reaches the page
// closes only the highest layer, and a press inside a popup opened later is that popup's.
import { describe, expect, it, vi } from "vitest";

import {
	DismissInteraction,
	type DismissInteractionProps,
	type OutsidePress,
} from "../../../src/foundation/dismiss/index.js";
import type { PageService } from "../../../src/foundation/kernel/index.js";
import { PopupTree, type PopupView } from "../../../src/foundation/popup/index.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";
import { popupNode } from "../../kit/kit-popup-tree.js";

/** One popup's dismissal, open, with the reasons it closed for. */
function popup(
	options: DismissInteractionProps = {},
	tree: PopupTree | null = null,
	nodeId = "popup",
	{
		page,
		Dismiss = DismissInteraction,
	}: { page?: PageService; Dismiss?: typeof DismissInteraction } = {},
) {
	const view: { open: boolean } & Pick<PopupView<FakeTypes>, "tree" | "nodeId" | "platform"> = {
		open: true,
		tree,
		nodeId,
		platform: { ...createFakePlatform(), page },
	};
	const reasons: string[] = [];
	const dismiss = new Dismiss<FakeTypes>(() => options, {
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
		inOwnElements: false,
		pressBacked: true,
		spared: false,
		...fields,
	};
}

/** Both popups claim `key` the way each platform listener does, before any of them answers. */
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
				target.dismiss.claimPress(pressEvent, true);
				other.dismiss.claimPress(pressEvent, false);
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
					other.dismiss.touchStart({ x: 0, y: 0 }, false);
					other.dismiss.touchMove({ x: 6, y: 0 }, outside(through()));
					other.dismiss.touchEnd(outside(through()));
				},
			},
			{
				name: "a sloppy touch that moves far",
				mode: "sloppy" as const,
				press: ({ other, through }: ReturnType<typeof stack>) => {
					other.dismiss.touchSeen();
					other.dismiss.touchStart({ x: 0, y: 0 }, false);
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
		newer.dismiss.claimPress(pressEvent, true);
		older.dismiss.press(outside(pressEvent, { eventType: "click", pressBacked: false }));
		expect(older.reasons).toEqual(["outside-press"]);
	});

	describe("with a second copy of the library on the page", () => {
		/** A page both copies share values on, as a platform's page service keeps them. */
		function sharedPage(): PageService {
			const values = new Map<string, object>();
			return {
				shared: <V extends object>(key: string, create: () => V): V => {
					if (!values.has(key)) {
						values.set(key, create());
					}
					return values.get(key) as V;
				},
			};
		}

		/** The second copy's DismissInteraction: the module loaded again. */
		async function secondCopy(): Promise<typeof DismissInteraction> {
			vi.resetModules();
			const copy = await import("../../../src/foundation/dismiss/index.js");
			expect(copy.DismissInteraction).not.toBe(DismissInteraction);
			return copy.DismissInteraction;
		}

		it("closes only the popup opened last on an Escape that reaches the page", async () => {
			const page = sharedPage();
			const Dismiss = await secondCopy();
			const older = popup({}, null, "older", { page });
			const newer = popup({}, null, "newer", { page, Dismiss });
			older.dismiss.opened();
			newer.dismiss.opened();
			const key = event();
			claimEscape(key, older, newer);

			expect(older.dismiss.pageEscape(key)).toBeNull();
			expect(newer.dismiss.pageEscape(key)).not.toBeNull();
			expect([older.reasons, newer.reasons]).toEqual([[], ["escape-key"]]);
		});

		it("leaves the popup underneath open on a press inside the popup opened last", async () => {
			const page = sharedPage();
			const Dismiss = await secondCopy();
			const older = popup({ outsidePressEvent: "intentional" }, null, "older", { page });
			const newer = popup({}, null, "newer", { page, Dismiss });
			older.dismiss.opened();
			newer.dismiss.opened();
			const pressEvent = event();

			newer.dismiss.claimPress(pressEvent, true);
			older.dismiss.press(outside(pressEvent, { eventType: "click", pressBacked: false }));

			expect(older.reasons).toEqual([]);
		});
	});
});
