// `elementOf`: from what OpenTUI hands a host (an event's target, the focused renderable) back to
// the element that stands for it.

import type { Renderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { elementOf } from "../../src/app/index.ts";
import { rendererFixture } from "../renderer/renderer-fixture.ts";

describe("elementOf", () => {
	it("gives the element whose renderable it is, and the root for the renderer's root", async () => {
		const { root, setup, element } = await rendererFixture();
		const box = element("box");
		const input = element("input", {}, box);
		expect(elementOf(box.renderable)).toBe(box);
		expect(elementOf(input.renderable)).toBe(input);
		expect(elementOf(setup.renderer.root)).toBe(root);
	});

	it("gives the element whose loose text an anonymous text shows", async () => {
		const { root, element, text } = await rendererFixture();
		const box = element("box");
		text("loose", box);
		const anonymous = (box.renderable as Renderable).getChildren()[0];
		expect(anonymous).toBeDefined();
		expect(elementOf(anonymous)).toBe(box);
		expect(elementOf(root.renderable)).toBe(root);
	});

	it("gives null once the element is removed, and for nothing", async () => {
		const { renderer, element, text } = await rendererFixture();
		const box = element("box");
		text("loose", box);
		const renderable = box.renderable as Renderable;
		const anonymous = renderable.getChildren()[0];
		renderer.remove(box);
		expect(elementOf(renderable)).toBeNull();
		expect(elementOf(anonymous)).toBeNull();
		expect(elementOf(null)).toBeNull();
	});

	it("gives the element OpenTUI reports focused", async () => {
		const { setup, element } = await rendererFixture();
		const input = element("input");
		const reported: unknown[] = [];
		setup.renderer.on("focused_renderable", (renderable: Renderable | null) =>
			reported.push(elementOf(renderable)),
		);
		input.focus();
		expect(elementOf(setup.renderer.currentFocusedRenderable)).toBe(input);
		expect(reported).toEqual([input]);
	});
});
