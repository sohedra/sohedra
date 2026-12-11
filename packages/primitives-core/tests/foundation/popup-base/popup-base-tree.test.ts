// PopupTree and its lookups: the open descendants and the ancestors of a node.
import { describe, expect, it } from "vitest";

import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { popupNode as node } from "../../kit/kit-popup-tree.js";

describe("getNodeChildren and getNodeAncestors", () => {
	it("finds open descendants and ancestors", () => {
		const tree = new PopupTree();
		const nodes = [
			node("a", null, true),
			node("b", "a", true),
			node("c", "b", false),
			node("d", "c", true),
		];
		nodes.forEach((n) => tree.addNode(n));
		expect(tree.children("a").map((n) => n.id)).toEqual(["b", "d"]);
		expect(tree.children("a", { onlyOpenChildren: false }).map((n) => n.id)).toEqual([
			"b",
			"c",
			"d",
		]);
		expect(tree.ancestors("d").map((n) => n.id)).toEqual(["c", "b", "a"]);
		tree.removeNode(nodes[1]);
		expect(tree.children("a")).toEqual([]);
	});

	it("finds open descendants behind a node with no context", () => {
		const tree = new PopupTree();
		tree.addNode(node("a", null, true));
		tree.addNode({ id: "b", parentId: "a", context: null });
		tree.addNode(node("c", "b", true));
		expect(tree.children("a").map((n) => n.id)).toEqual(["c"]);
		expect(tree.ancestors("c").map((n) => n.id)).toEqual(["b", "a"]);
	});

	it("keeps a node whose parent is in another tree, with no ancestors here", () => {
		const tree = new PopupTree();
		tree.addNode(node("menu", "outside", true));
		tree.addNode(node("submenu", "menu", true));
		expect(tree.nodes.map((n) => n.id)).toEqual(["menu", "submenu"]);
		expect(tree.ancestors("submenu").map((n) => n.id)).toEqual(["menu"]);
	});
});
