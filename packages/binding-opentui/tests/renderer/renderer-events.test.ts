// Events: the listeners Svelte adds to an element, called through one function per event on its
// renderable.

import type { SelectRenderable } from "@opentui/core";
import { describe, expect, it, vi } from "vitest";

import { rendererFixture } from "./renderer-fixture.ts";

describe("a listener", () => {
	it("added before the renderable is made, hears the renderable's event", async () => {
		const { renderer, root, setup } = await rendererFixture();
		const box = renderer.createElement("box");
		renderer.setAttribute(box, "width", 4);
		renderer.setAttribute(box, "height", 2);
		const onDown = vi.fn();
		renderer.addEventListener(box, "MouseDown", onDown);
		renderer.insert(root, box, null);
		await setup.renderOnce();
		await setup.mockMouse.click(1, 1);
		expect(onDown).toHaveBeenCalledOnce();
	});

	it("runs beside the others of its event, and the event stops once the last is removed", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const box = element("box", { width: 4, height: 2 });
		const first = vi.fn();
		const second = vi.fn();
		renderer.addEventListener(box, "MouseDown", first);
		renderer.addEventListener(box, "MouseDown", second);
		await setup.renderOnce();
		await setup.mockMouse.click(1, 1);
		renderer.removeEventListener(box, "MouseDown", first);
		await setup.mockMouse.click(1, 1);
		renderer.removeEventListener(box, "MouseDown", second);
		expect(box.renderable).toHaveProperty("onMouseDown", undefined);
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).toHaveBeenCalledTimes(2);
	});

	it("of an input's own event hears it", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const input = element("input", { width: 10, focused: true });
		const onInput = vi.fn();
		renderer.addEventListener(input, "Input", onInput);
		await setup.mockInput.typeText("ab");
		expect(onInput).toHaveBeenLastCalledWith("ab");
	});

	it("gets every argument of its event, and gives back its result", async () => {
		const { renderer, element } = await rendererFixture();
		const options = [
			{ name: "a", description: "" },
			{ name: "b", description: "" },
		];
		const select = element("select", { options, width: 10, height: 4 });
		const onChange = vi.fn();
		renderer.addEventListener(select, "Change", onChange);
		// Boundary: a select's renderable is a SelectRenderable.
		(select.renderable as SelectRenderable).moveDown();
		expect(onChange).toHaveBeenCalledWith(1, options[1]);
		const code = element("code", { content: "x" });
		const highlights = vi.fn(() => []);
		renderer.addEventListener(code, "Highlight", highlights);
		expect(code.renderable).toHaveProperty("onHighlight");
		const dispatch = (
			code.renderable as unknown as { onHighlight: (...args: unknown[]) => unknown }
		).onHighlight;
		expect(dispatch([1], {})).toEqual([]);
		expect(highlights).toHaveBeenCalledWith([1], {});
	});

	it("of an event of the element's own, such as a textarea's onContentChange, is taken", async () => {
		const { renderer, element } = await rendererFixture();
		const textarea = element("textarea");
		expect(() => renderer.addEventListener(textarea, "ContentChange", () => {})).not.toThrow();
		const box = element("box");
		expect(() => renderer.addEventListener(box, "ContentChange", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
	});

	it("of an event OpenTUI does not have, or spelled in lower case, is an error with its code", async () => {
		const { renderer, element } = await rendererFixture();
		const box = element("box");
		expect(() => renderer.addEventListener(box, "Click", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
		expect(() => renderer.addEventListener(box, "mousedown", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
		const bold = element("b", {}, element("text"));
		expect(() => renderer.addEventListener(bold, "MouseDown", () => {})).toThrow(
			"Put the listener on the <text>",
		);
	});
});
