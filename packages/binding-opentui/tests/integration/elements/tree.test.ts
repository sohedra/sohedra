import { BoxRenderable } from "@opentui/core";
import type { Renderable } from "@opentui/core";
import { describe, expect, it, vi } from "vitest";

import { extend } from "../../../src/index.ts";
import { start } from "../../helpers/app.ts";
import { rendererFixture } from "../../helpers/tree.ts";

describe("an element", () => {
	it("gets its renderable once attached, with the attributes it collected", async () => {
		const { renderer, root, frame } = await rendererFixture();
		const box = renderer.createElement("box");
		renderer.setAttribute(box, "border", true);
		renderer.setAttribute(box, "width", 6);
		renderer.setAttribute(box, "height", 3);
		expect(box.renderable).toBeNull();
		renderer.insert(root, box, null);
		expect(box.renderable).toBeInstanceOf(BoxRenderable);
		expect(await frame()).toBe("┌────┐\n│    │\n└────┘");
	});

	it("built while detached, gets its subtree's renderables when it is attached", async () => {
		const { renderer, root, frame } = await rendererFixture();
		const box = renderer.createElement("box");
		const text = renderer.createElement("text");
		renderer.insert(box, text, null);
		renderer.insert(text, renderer.createText("hi"), null);
		expect(text.renderable).toBeNull();
		renderer.insert(root, box, null);
		expect(await frame()).toBe("hi");
	});

	it("goes before its anchor's renderable, across comments and fragments", async () => {
		const { renderer, root, element, text, frame } = await rendererFixture();
		text("a", element("text"));
		const anchor = renderer.createComment("");
		renderer.insert(root, anchor, null);
		text("c", element("text"));
		const fragment = renderer.createFragment();
		const b = renderer.createElement("text");
		renderer.insert(b, renderer.createText("b"), null);
		renderer.insert(fragment, b, null);
		renderer.insert(root, fragment, anchor);
		expect(fragment.firstChild).toBeNull();
		expect(await frame()).toBe("a\nb\nc");
	});

	it("moves with the same renderable, as a reordered row does", async () => {
		const { renderer, root, element, text, frame } = await rendererFixture();
		const a = element("text");
		text("a", a);
		const b = element("text");
		text("b", b);
		const made = b.renderable;
		renderer.insert(root, b, a);
		expect(b.renderable).toBe(made);
		expect(await frame()).toBe("b\na");
	});

	it("leaves the screen at once, and is destroyed with its subtree after the current work", async () => {
		const { renderer, element, text, frame, setup } = await rendererFixture();
		const box = element("box");
		const inner = element("text", {}, box);
		text("gone", inner);
		// Boundary: a box and a text are renderables.
		const boxObject = box.renderable as Renderable;
		const innerObject = inner.renderable as Renderable;
		renderer.remove(box);
		expect(setup.renderer.root.getChildren()).toEqual([]);
		expect(box.renderable).toBe(boxObject);
		expect(boxObject.isDestroyed).toBe(false);
		await Promise.resolve();
		expect(boxObject.isDestroyed).toBe(true);
		expect(innerObject.isDestroyed).toBe(true);
		expect(await frame()).toBe("");
	});

	it("keeps its object when it is put back in the same work", async () => {
		const { renderer, root, element, text, frame } = await rendererFixture();
		const box = element("text");
		text("back", box);
		const object = box.renderable;
		renderer.remove(box);
		renderer.insert(root, box, null);
		await Promise.resolve();
		expect(box.renderable).toBe(object);
		expect(await frame()).toBe("back");
	});

	it("put back after it was destroyed, gets a new object", async () => {
		const { renderer, root, element, text, frame } = await rendererFixture();
		const box = element("text", { fg: "red" });
		text("back", box);
		const object = box.renderable;
		renderer.remove(box);
		await Promise.resolve();
		renderer.insert(root, box, null);
		expect(box.renderable).not.toBe(object);
		expect(await frame()).toBe("back");
	});

	it("with a tag OpenTUI has no element for, is an error with its code", async () => {
		const { renderer } = await rendererFixture();
		expect(() => renderer.createElement("view")).toThrow(
			expect.objectContaining({ code: "unknown_element" }),
		);
	});

	it("that is a block, inside a text, is an error with its code", async () => {
		const { renderer, element } = await rendererFixture();
		const text = element("text");
		const box = renderer.createElement("box");
		expect(() => renderer.insert(text, box, null)).toThrow(
			expect.objectContaining({ code: "block_in_text" }),
		);
	});
});

describe("tree order", () => {
	it("compares two nodes, a node before what is inside it", async () => {
		const { element } = await rendererFixture();
		const box = element("box");
		const inner = element("text", {}, box);
		const after = element("text");
		expect(box.compareOrder(after)).toBeLessThan(0);
		expect(after.compareOrder(box)).toBeGreaterThan(0);
		expect(box.compareOrder(inner)).toBeLessThan(0);
		expect(inner.compareOrder(after)).toBeLessThan(0);
		expect(box.compareOrder(box)).toBe(0);
	});

	it("puts a node out of the app after one in it, and two out of it as equal", async () => {
		const { renderer, element } = await rendererFixture();
		const box = element("box");
		const removed = element("box");
		renderer.remove(removed);
		const unborn = renderer.createElement("text");
		const inside = renderer.createElement("text");
		renderer.insert(unborn, inside, null);
		expect(box.compareOrder(removed)).toBeLessThan(0);
		expect(removed.compareOrder(box)).toBeGreaterThan(0);
		expect(inside.compareOrder(box)).toBeGreaterThan(0);
		expect(removed.compareOrder(unborn)).toBe(0);
	});

	it("compares the nodes of two apps as equal", async () => {
		const first = await rendererFixture();
		const second = await rendererFixture();
		expect(first.element("box").compareOrder(second.element("box"))).toBe(0);
	});
});

describe("contains", () => {
	it("is true for the node itself and what is inside it, at any depth", async () => {
		const { root, element } = await rendererFixture();
		const box = element("box");
		const deep = element("text", {}, element("box", {}, box));
		const beside = element("box");
		expect(box.contains(box)).toBe(true);
		expect(box.contains(deep)).toBe(true);
		expect(root.contains(deep)).toBe(true);
		expect(deep.contains(box)).toBe(false);
		expect(box.contains(beside)).toBe(false);
		expect(box.contains(null)).toBe(false);
		expect(box.contains(undefined)).toBe(false);
	});
});

it("a move in the same parent does not tell the object that it was removed", async () => {
	const onRemove = vi.fn();
	class Row extends BoxRenderable {
		protected override onRemove(): void {
			onRemove();
		}
	}
	extend({ "x-row": Row });
	const Sorted = svelte`
		<script>let rows = $state(["a", "b", "c"]); export const set = (next) => (rows = next);</script>
		{#each rows as row (row)}<x-row>{row}</x-row>{/each}
	`;
	const app = await start(Sorted);
	app.exports.set(["c", "a", "b"]);
	expect(await app.frame()).toBe("c\na\nb");
	expect(onRemove).not.toHaveBeenCalled();
	app.exports.set(["c"]);
	expect(await app.frame()).toBe("c");
	expect(onRemove).toHaveBeenCalledTimes(2);
});

it("a live element moved into one that is not on the screen yet comes with it", async () => {
	const { renderer, root, element, text, frame } = await rendererFixture();
	const moved = element("text");
	text("moved", moved);
	const outer = renderer.createElement("box");
	renderer.insert(outer, moved, null);
	renderer.insert(root, outer, null);
	await Promise.resolve();
	expect(await frame()).toBe("moved");
});
