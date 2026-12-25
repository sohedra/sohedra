import { TextAttributes, TextRenderable } from "@opentui/core";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ElementNode } from "../../../src/elements/element-node.ts";
import { rendererFixture } from "../../helpers/tree.ts";

/** How many texts `box` shows, the anonymous ones among them. */
function textsIn(box: ElementNode): number {
	const children = box.renderable?.getChildren() ?? [];
	return children.filter((child) => child instanceof TextRenderable).length;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("text in a box", () => {
	it("shows, the texts of one run in one anonymous text", async () => {
		const { element, text, frame } = await rendererFixture();
		const box = element("box");
		text("Count: ", box);
		const count = text("1", box);
		expect(await frame()).toBe("Count: 1");
		expect(textsIn(box)).toBe(1);
		expect(count.renderable?.parent).not.toBeNull();
	});

	it("follows its text as it changes", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		text("Count: ", box);
		const count = text("1", box);
		renderer.setText(count, "2");
		expect(await frame()).toBe("Count: 2");
	});

	it("is split in two runs by a block element, and joined again when it goes", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		text("a", box);
		const middle = element("text", {}, box);
		text("mid", middle);
		text("b", box);
		expect(await frame()).toBe("a\nmid\nb");
		expect(textsIn(box)).toBe(3);
		renderer.remove(middle);
		expect(await frame()).toBe("ab");
		expect(textsIn(box)).toBe(1);
	});

	it("is split by a block element inserted into the run", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		text("a", box);
		const b = text("b", box);
		const middle = renderer.createElement("text");
		renderer.insert(middle, renderer.createText("mid"), null);
		renderer.insert(box, middle, b);
		expect(await frame()).toBe("a\nmid\nb");
		expect(textsIn(box)).toBe(3);
	});

	it("goes after a block element inserted before the run", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		const a = text("a", box);
		const first = renderer.createElement("text");
		renderer.insert(first, renderer.createText("first"), null);
		renderer.insert(box, first, a);
		expect(await frame()).toBe("first\na");
	});

	it("of white space alone gets no text, until it has more", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		const space = text("  ", box);
		expect(textsIn(box)).toBe(0);
		renderer.setText(space, "x");
		expect(await frame()).toBe("x");
		expect(textsIn(box)).toBe(1);
		renderer.setText(space, " ");
		expect(textsIn(box)).toBe(0);
		expect(await frame()).toBe("");
	});

	it("is joined by an inline element, which keeps its own style", async () => {
		const { element, text, frame, setup } = await rendererFixture();
		const box = element("box");
		text("Hello ", box);
		text("world", element("b", {}, box));
		expect(await frame()).toBe("Hello world");
		expect(textsIn(box)).toBe(1);
		const spans = setup.captureSpans().lines[0]!.spans;
		const world = spans.find((span) => span.text.includes("world"))!;
		expect(world.attributes & TextAttributes.BOLD).toBe(TextAttributes.BOLD);
	});

	it("goes, with its run's text, when it is removed", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		const only = text("bye", box);
		renderer.remove(only);
		expect(textsIn(box)).toBe(0);
		expect(await frame()).toBe("");
	});

	it("comes in at its place among comments and fragments", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box");
		text("a", box);
		const anchor = renderer.createComment("");
		renderer.insert(box, anchor, null);
		text("c", box);
		const fragment = renderer.createFragment();
		renderer.insert(fragment, renderer.createText("b"), null);
		renderer.insert(box, fragment, anchor);
		expect(await frame()).toBe("abc");
	});
});

describe("text where no text goes", () => {
	it("shows nothing and warns once, naming the element", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { element, text } = await rendererFixture();
		const input = element("input");
		text("label", input);
		text("label", element("input"));
		expect(warn).toHaveBeenCalledOnce();
		expect(warn.mock.calls[0]![0]).toContain('<input> takes nothing between its tags, so "label"');
	});

	it("warns when its text is set later", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { renderer, element, text } = await rendererFixture();
		const empty = text("", element("select"));
		expect(warn).not.toHaveBeenCalled();
		renderer.setText(empty, "late");
		expect(warn.mock.calls[0]![0]).toContain('<select> takes nothing between its tags, so "late"');
	});
});
