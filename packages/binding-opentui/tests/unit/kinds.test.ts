import {
	BoxRenderable,
	FrameBufferRenderable,
	Renderable,
	ScrollBoxRenderable,
	TextareaRenderable,
} from "@opentui/core";
import type { RenderContext } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { extend, kindOf } from "../../src/elements/kinds.ts";
import { ELEMENTS } from "../../src/shared/index.ts";
import { rendererFixture } from "../helpers/tree.ts";

it("every element the build allows can be made", () => {
	expect(Object.keys(ELEMENTS).filter((tag) => kindOf(tag) === undefined)).toEqual([]);
});

describe("an element added with extend", () => {
	it("is of the kind of the class of OpenTUI's nearest to its own", () => {
		class Pane extends ScrollBoxRenderable {}
		class Editor extends TextareaRenderable {}
		class Canvas extends FrameBufferRenderable {}
		class Bare extends Renderable {}
		extend({ "x-pane": Pane, "x-editor": Editor, "x-canvas": Canvas, "x-bare": Bare });
		expect(kindOf("x-pane")!.parts).toContain("contentOptions");
		expect(kindOf("x-editor")!.defaults.get("scrollSpeed")).toBe(16);
		expect(kindOf("x-canvas")!.content).toBe("none");
		expect(kindOf("x-bare")!.content).toBe("runs");
	});

	it("takes an option that has only a getter from the start, and refuses to change it", async () => {
		class Scene extends BoxRenderable {
			readonly #scene: unknown;
			constructor(context: RenderContext, { scene, ...options }: { scene: unknown }) {
				super(context, options);
				this.#scene = scene;
			}
			get scene(): unknown {
				return this.#scene;
			}
		}
		extend({ "x-scene": Scene });
		const { renderer, element } = await rendererFixture();
		const scene = element("x-scene", { scene: "first" });
		expect((scene.renderable as Scene).scene).toBe("first");
		expect(() => renderer.setAttribute(scene, "scene", "second")).toThrow(
			expect.objectContaining({ code: "constructor_only_option" }),
		);
	});

	it("takes focus and gives it back, though OpenTUI has only a getter for it", async () => {
		extend({ "x-box": class extends BoxRenderable {} });
		const { renderer, element } = await rendererFixture();
		const box = element("x-box", { focusable: true, focused: true });
		const object = box.renderable as BoxRenderable;
		expect(object.focused).toBe(true);
		renderer.setAttribute(box, "focused", false);
		expect(object.focused).toBe(false);
	});

	it("goes back to the defaults the app gives", async () => {
		class Code extends BoxRenderable {
			content: string;
			constructor(context: RenderContext, options: { content?: string }) {
				super(context, options as never);
				this.content = options.content ?? "none";
			}
		}
		extend({ "x-code": { class: Code, defaults: { content: "none" } } });
		const { renderer, element } = await rendererFixture();
		const code = element("x-code", { content: "some" });
		renderer.removeAttribute(code, "content");
		expect((code.renderable as Code).content).toBe("none");
	});
});
