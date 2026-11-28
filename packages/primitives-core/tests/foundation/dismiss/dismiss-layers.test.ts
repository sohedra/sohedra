// Popups that stack without nesting in one tree: each opening takes a layer above the popups open
// before it, and an Escape that reaches the page closes only the highest layer.
import { describe, expect, it } from "vitest";

import {
	DismissInteraction,
	type DismissInteractionProps,
} from "../../../src/foundation/dismiss/index.js";
import { PopupTree, type PopupView } from "../../../src/foundation/popup/index.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";
import { popupNode } from "../../kit/kit-popup-tree.js";

/** One popup's dismissal, open, with the reasons it closed for. */
function popup(
	options: DismissInteractionProps = {},
	tree: PopupTree | null = null,
	nodeId = "popup",
) {
	const view: { open: boolean } & Pick<PopupView<FakeTypes>, "tree" | "nodeId" | "platform"> = {
		open: true,
		tree,
		nodeId,
		platform: createFakePlatform(),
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
});
