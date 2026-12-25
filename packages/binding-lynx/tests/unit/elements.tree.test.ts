// Both threads' element trees joined by hand, with Svelte's renderer calls written out: what the
// renderer allows and no page of today's Svelte does. The rest is in `integration/elements.page`.

import { describe, expect, it } from "@rstest/core";

import type { ElementNode } from "../../src/background/elements/element-node.ts";
import { ElementTreeBackground } from "../../src/background/elements/element-tree.ts";
import renderer from "../../src/background/elements/renderer.ts";
import type { TreeNode } from "../../src/background/elements/tree-node.ts";
import { AfterFlushQueues } from "../../src/main-thread/after-flush.ts";
import { ElementTreeMainThread } from "../../src/main-thread/elements/element-tree.ts";
import { Op } from "../../src/shared/messages/ops.ts";
import { WaitingCalls } from "../../src/shared/messages/waiting-calls.ts";
import { pageElements, treeDeps } from "../helpers/drawn.ts";
import { TestEngine } from "../helpers/engine.ts";

/** Both threads' element trees of one page, joined as patches join them. */
function elementTrees() {
	let ops: unknown[] = [];
	const calls = new WaitingCalls();
	const reported: unknown[] = [];
	const background = new ElementTreeBackground({
		ops: () => ops,
		warnings: null,
		call: () => calls.make(),
		keep: () => {},
		forget: () => {},
		observe: () => {},
		report: (error) => reported.push(error),
	});
	const lynx = new TestEngine();
	const report = (error: unknown): void => {
		reported.push(error);
	};
	const mainThread = new ElementTreeMainThread(
		lynx,
		lynx.page,
		noCalls(lynx),
		pageElements(lynx, report),
		treeDeps(report),
	);

	return {
		root: background.root,
		lynx,
		mainThread,
		reported,
		/** Sends what was queued and applies it. */
		send(): void {
			const sent = ops;
			ops = [];
			mainThread.apply(sent);
			lynx.__FlushElementTree(lynx.page, {});
		},
	};
}

/** A main-thread tree's calls, for trees no call reaches: the page's tests ask through `mountPage`. */
function noCalls(globals: TestEngine): AfterFlushQueues {
	return new AfterFlushQueues(globals, () => {});
}

function element(tag: string, children: TreeNode[] = []): ElementNode {
	const node = renderer.createElement(tag);
	for (const child of children) {
		renderer.insert(node, child, null);
	}
	return node;
}

function row(key: string, children: TreeNode[]): ElementNode {
	const node = element("list-item", children);
	renderer.setAttribute(node, "item-key", key);
	return node;
}

describe("ElementTree", () => {
	describe("a move to another row", () => {
		it("makes a row again in the list it goes to, and an element in its new row", () => {
			const page = elementTrees();
			const a = row("a", [element("image")]);
			const b = row("b", [element("text")]);
			const left = element("list", [a, b]);
			const right = element("list");
			renderer.insert(page.root, element("view", [left, right]), null);
			page.send();

			renderer.insert(right, a, null);
			renderer.insert(a, b.firstChild as ElementNode, null);
			page.send();

			expect(page.lynx.markup()).toBe(
				'<view><list><list-item item-key="b"></list-item></list>' +
					'<list><list-item item-key="a"><image></image><text></text></list-item></list></view>',
			);
			expect(page.reported).toEqual([]);
		});
	});

	describe("a node that comes back", () => {
		it("releases a node Svelte removed, and makes it again if it comes back", () => {
			const page = elementTrees();
			const image = element("image");
			const branch = element("view", [image]);
			renderer.insert(page.root, branch, null);
			page.send();

			renderer.remove(branch);
			page.send();

			expect([branch.elementId, image.elementId]).toEqual([0, 0]);
			expect(page.lynx.markup()).toBe("");

			renderer.insert(page.root, branch, null);
			page.send();

			expect(page.lynx.markup()).toBe("<view><image></image></view>");
			expect(page.lynx.made).toBe(4);
			expect(page.reported).toEqual([]);
		});
	});

	describe("an attribute", () => {
		it("reads back as text, as the DOM gives it, and an object or a function as none", () => {
			const box = element("view");
			renderer.setAttribute(box, "count", 2);
			renderer.setAttribute(box, "config", { a: 1 });
			renderer.setAttribute(box, "onpick", () => "the source");

			expect(renderer.getAttribute(box, "count")).toBe("2");
			expect(renderer.getAttribute(box, "config")).toBeNull();
			expect(renderer.getAttribute(box, "onpick")).toBeNull();
			expect(renderer.getAttribute(box, "missing")).toBeNull();
		});

		it("is sent when it is the same object, which may have changed inside", () => {
			const page = elementTrees();
			const box = element("view");
			const style = { color: "red" };
			renderer.insert(page.root, box, null);
			renderer.setAttribute(box, "style", style);
			page.send();

			style.color = "blue";
			renderer.setAttribute(box, "style", style);
			page.send();

			expect(page.lynx.calls("__SetInlineStyles")).toBe(2);
		});
	});

	describe("the main thread's element tree", () => {
		it("skips an op that throws, reports it, and applies the rest", () => {
			const page = elementTrees();
			page.mainThread.apply([Op.Insert, 1, 99, 0, Op.CreateElement, 2, "view", Op.Insert, 1, 2, 0]);

			expect(page.reported).toHaveLength(1);
			expect(page.lynx.markup()).toBe("<view></view>");
		});

		it("clears only the elements it put on the root", () => {
			const page = elementTrees();
			const report = (error: unknown): void => {
				page.reported.push(error);
			};
			const elements = pageElements(page.lynx, report);
			const next = new ElementTreeMainThread(
				page.lynx,
				page.lynx.page,
				noCalls(page.lynx),
				elements,
				treeDeps(report),
			);
			page.mainThread.apply([Op.CreateElement, 2, "old", Op.Insert, 1, 2, 0]);
			next.apply([Op.CreateElement, 2, "new", Op.Insert, 1, 2, 0]);

			page.mainThread.clear();

			expect(page.lynx.markup()).toBe("<new></new>");
			expect(page.reported).toEqual([]);
		});
	});
});
