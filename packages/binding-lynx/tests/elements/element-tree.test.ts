// Both threads' element trees joined by hand, with Svelte's renderer calls written out: the rules
// for when a node gets a Lynx element, where it goes, and when the element is let go.

import { describe, expect, it } from "@rstest/core";

import type { ElementNode } from "../../src/elements/element-node.bts.ts";
import { ElementTreeBackground } from "../../src/elements/element-tree.bts.ts";
import { ElementTreeMainThread } from "../../src/elements/element-tree.mts.ts";
import { Op } from "../../src/elements/ops.ts";
import renderer from "../../src/elements/renderer.bts.ts";
import type { TreeNode } from "../../src/elements/tree-node.bts.ts";
import { CallQueues } from "../../src/page/call-queues.mts.ts";
import { WaitingCalls } from "../../src/page/waiting-calls.ts";
import { pageElements, treeDeps } from "../kit/kit-drawn.ts";
import { TestEngine } from "../kit/kit-engine.ts";

/** Both threads' element trees of one page, joined as patches join them. */
function elementTrees() {
	let ops: unknown[] = [];
	const misplaced: string[] = [];
	const calls = new WaitingCalls();
	const reported: unknown[] = [];
	const background = new ElementTreeBackground({
		ops: () => ops,
		warn: (text) => misplaced.push(text),
		call: () => calls.make(),
		hold: () => {},
		letGo: () => {},
		report: (error) => reported.push(error),
	});
	const lynx = new TestEngine();
	const report = (error: unknown): void => {
		reported.push(error);
	};
	const mainThread = new ElementTreeMainThread(
		lynx,
		lynx.page,
		noCalls(),
		pageElements(lynx, report),
		treeDeps(report),
	);

	return {
		root: background.root,
		lynx,
		mainThread,
		misplaced,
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
function noCalls(): CallQueues {
	return new CallQueues({ requestAnimationFrame() {}, reply() {} });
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

	describe("crossing", () => {
		it("shows an element with its attributes and what it holds when it goes under the root", () => {
			const page = elementTrees();
			const card = element("view", [element("text", [renderer.createText("Hi")])]);
			renderer.setAttribute(card, "class", "card");

			renderer.insert(page.root, card, null);
			page.send();

			expect(page.lynx.markup()).toBe('<view class="card"><text>Hi</text></view>');
			expect(page.lynx.made).toBe(3);
			expect(page.reported).toEqual([]);
		});

		it("makes nothing for a node off the page, and sets its state once when it goes on", () => {
			const page = elementTrees();
			const box = element("view");
			renderer.setAttribute(box, "class", "a");
			renderer.setAttribute(box, "class", "b");
			renderer.setAttribute(box, "hidden", true);
			renderer.removeAttribute(box, "hidden");
			const fragment = renderer.createFragment();
			renderer.insert(fragment, box, null);
			page.send();
			expect(page.lynx.made).toBe(0);

			renderer.insert(page.root, fragment, null);
			page.send();

			expect(page.lynx.markup()).toBe('<view class="b"></view>');
			expect(page.lynx.calls("__SetClasses")).toBe(1);
			expect(page.lynx.calls("__SetAttribute")).toBe(0);
		});

		it("inserts before the next sibling that has a Lynx element, past Svelte's anchors", () => {
			const page = elementTrees();
			const anchor = renderer.createComment("");
			renderer.insert(page.root, element("first"), null);
			renderer.insert(page.root, anchor, null);
			renderer.insert(page.root, element("last"), anchor);
			renderer.insert(page.root, element("zero"), renderer.getFirstChild(page.root));
			page.send();

			expect(page.lynx.markup()).toBe("<zero></zero><first></first><last></last>");
		});

		it("gives every node of a page its own id, never used again", () => {
			const page = elementTrees();
			const first = element("view");
			renderer.insert(page.root, first, null);
			const firstId = first.elementId;
			renderer.remove(first);
			const second = element("view");
			renderer.insert(page.root, second, null);
			page.send();

			expect(second.elementId).not.toBe(firstId);
			expect(page.lynx.markup()).toBe("<view></view>");
		});
	});

	describe("text", () => {
		it("drops blank text outside a text element and reports the rest", () => {
			const page = elementTrees();
			const row = element("view", [renderer.createText("  "), renderer.createText("Hello")]);
			const later = renderer.createText("");
			renderer.insert(row, later, null);

			renderer.insert(page.root, row, null);
			renderer.setText(later, "World");
			page.send();

			expect(page.lynx.markup()).toBe("<view></view>");
			expect(page.misplaced).toEqual([
				expect.stringContaining('"Hello" in <view>'),
				expect.stringContaining('"World" in <view>'),
			]);
		});

		it("keeps blank text inside a text element, and updates text there", () => {
			const page = elementTrees();
			const words = renderer.createText(" ");
			renderer.insert(page.root, element("text", [words]), null);
			page.send();
			expect(page.lynx.markup()).toBe("<text> </text>");

			renderer.setText(words, "Bye");
			page.send();

			expect(page.lynx.markup()).toBe("<text>Bye</text>");
			expect(page.misplaced).toEqual([]);
		});
	});

	describe("leaving the page", () => {
		it("keeps a node's Lynx element while Svelte holds it offscreen, and moves it back", () => {
			const page = elementTrees();
			const before = element("before");
			const branch = element("view", [element("image")]);
			renderer.insert(page.root, before, null);
			renderer.insert(page.root, branch, null);
			page.send();
			const shown = page.lynx.inspect(page.lynx.page).children[1];

			const offscreen = renderer.createFragment();
			renderer.insert(offscreen, branch, null);
			renderer.setAttribute(branch, "class", "updated");
			page.send();
			expect(page.lynx.markup()).toBe("<before></before>");

			renderer.insert(page.root, offscreen, before);
			page.send();

			expect(page.lynx.markup()).toBe(
				'<view class="updated"><image></image></view><before></before>',
			);
			expect(page.lynx.inspect(page.lynx.page).children[0]).toBe(shown);
			expect(page.lynx.made).toBe(3);
		});

		it("releases a removed node and every one under it, and makes it again if it comes back", () => {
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

		it("releases a node Svelte destroys while it is offscreen, without taking it off a parent", () => {
			const page = elementTrees();
			const branch = element("view");
			renderer.insert(page.root, branch, null);
			page.send();
			renderer.insert(renderer.createFragment(), branch, null);
			page.send();

			renderer.remove(branch);
			page.send();

			expect(branch.elementId).toBe(0);
			expect(page.lynx.calls("__RemoveElement")).toBe(1);
			expect(page.reported).toEqual([]);
		});
	});

	describe("styles set from code", () => {
		it("go with an element that goes on the page after they were set", () => {
			const page = elementTrees();
			const box = element("view");
			renderer.setAttribute(box, "style", "color: red;");
			box.setStyleProperty("opacity", 0.5);
			box.setStyleProperty("width", null);

			renderer.insert(page.root, box, null);
			page.send();

			expect(page.lynx.markup()).toBe('<view style="color: red; opacity: 0.5;"></view>');
		});
	});

	describe("attributes on the main thread", () => {
		it("sets class, id, style and data through the element functions Lynx keeps them with", () => {
			const page = elementTrees();
			const box = element("view");
			renderer.setAttribute(box, "class", "a b");
			renderer.setAttribute(box, "id", "box");
			renderer.setAttribute(box, "style", "color: red");
			renderer.setAttribute(box, "data-index", 3);
			renderer.setAttribute(box, "data-kind", "card");
			renderer.insert(page.root, box, null);
			page.send();
			expect(page.lynx.markup()).toBe(
				'<view class="a b" id="box" style="color: red" data-index=3 data-kind="card"></view>',
			);

			renderer.removeAttribute(box, "class");
			renderer.removeAttribute(box, "id");
			renderer.removeAttribute(box, "style");
			renderer.removeAttribute(box, "data-index");
			page.send();

			expect(page.lynx.markup()).toBe('<view data-kind="card"></view>');
		});

		it("makes every element in the page's root", () => {
			const page = elementTrees();
			renderer.insert(page.root, element("view"), null);
			page.send();

			const [made] = page.lynx.inspect(page.lynx.page).children;
			expect(made?.madeIn).toBe(page.lynx.inspect(page.lynx.page).uid);
		});
	});

	describe("an attribute's value", () => {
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

		it("is never sent when it is a function, on an element on the page or one going on", () => {
			const page = elementTrees();
			const shown = element("view");
			renderer.insert(page.root, shown, null);
			renderer.setAttribute(shown, "onpick", () => {});
			const later = element("view");
			renderer.setAttribute(later, "onpick", () => {});
			renderer.insert(page.root, later, null);
			page.send();

			expect(page.lynx.calls("__SetAttribute")).toBe(0);
		});

		it("is not sent removed when it was never set", () => {
			const page = elementTrees();
			const box = element("view");
			renderer.insert(page.root, box, null);
			renderer.removeAttribute(box, "title");
			page.send();

			expect(page.lynx.calls("__SetAttribute")).toBe(0);
		});
	});

	describe("an attribute set again", () => {
		it("is not sent when it is the same text, number or boolean", () => {
			const page = elementTrees();
			const box = element("view");
			renderer.insert(page.root, box, null);
			renderer.setAttribute(box, "class", "card");
			renderer.setAttribute(box, "hidden", false);
			page.send();

			renderer.setAttribute(box, "class", "card");
			renderer.setAttribute(box, "hidden", false);
			page.send();

			expect(page.lynx.calls("__SetClasses")).toBe(1);
			expect(page.lynx.calls("__SetAttribute")).toBe(1);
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
				noCalls(),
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
