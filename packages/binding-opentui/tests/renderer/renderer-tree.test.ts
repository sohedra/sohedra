// The renderer's tree: when a node gets its renderable, and where it goes among its siblings.

import { BoxRenderable } from "@opentui/core";
import type { Renderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { rendererFixture } from "./renderer-fixture.ts";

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
		expect(fragment.first).toBeNull();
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

	it("is destroyed with its subtree as soon as it is removed", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		const inner = element("text", {}, box);
		text("gone", inner);
		// Boundary: a box and a text are renderables.
		const boxReal = box.renderable as Renderable;
		const innerReal = inner.renderable as Renderable;
		renderer.remove(box);
		expect(boxReal.isDestroyed).toBe(true);
		expect(innerReal.isDestroyed).toBe(true);
		expect(box.renderable).toBeNull();
		expect(await frame()).toBe("");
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
	it("compares two nodes, a node before what is inside it, and nodes of separate trees as equal", async () => {
		const { renderer, element } = await rendererFixture();
		const box = element("box");
		const inner = element("text", {}, box);
		const after = element("text");
		const apart = renderer.createElement("box");
		expect(box.compareOrder(after)).toBeLessThan(0);
		expect(after.compareOrder(box)).toBeGreaterThan(0);
		expect(box.compareOrder(inner)).toBeLessThan(0);
		expect(inner.compareOrder(after)).toBeLessThan(0);
		expect(box.compareOrder(apart)).toBe(0);
		expect(box.compareOrder(box)).toBe(0);
	});
});
