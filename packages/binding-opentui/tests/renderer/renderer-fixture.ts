// A renderer mounted on OpenTUI's test renderer, for the renderer's tests.

import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { afterEach } from "vitest";

import type { OpenTUINode } from "../../src/renderer/node.ts";
import { createOpenTUIRenderer } from "../../src/renderer/renderer.ts";
import type { OpenTUIRenderer } from "../../src/renderer/renderer.ts";

export interface RendererFixture {
	renderer: OpenTUIRenderer;
	/** The node bound to the test renderer's root. */
	root: OpenTUINode;
	setup: TestRendererSetup;
	/** Makes an element with `attributes` and puts it at the end of `parent` (the root by default). */
	element(tag: string, attributes?: Record<string, unknown>, parent?: OpenTUINode): OpenTUINode;
	/** Makes a text and puts it at the end of `parent`. */
	text(data: string, parent: OpenTUINode): OpenTUINode;
	/** The frame after a render, its lines without trailing spaces and without empty lines at the end. */
	frame(): Promise<string>;
}

const open: TestRendererSetup[] = [];

afterEach(async () => {
	for (const setup of open.splice(0)) await setup.dispose();
});

/** A renderer on a fresh test renderer of `width` by `height` cells, destroyed after the test. */
export async function rendererFixture(width = 20, height = 6): Promise<RendererFixture> {
	const setup = await createTestRenderer({ width, height });
	open.push(setup);
	const renderer = createOpenTUIRenderer();
	const root = renderer.rootOf(setup.renderer.root);
	return {
		renderer,
		root,
		setup,
		element(tag, attributes = {}, parent = root) {
			const node = renderer.createElement(tag);
			for (const [key, value] of Object.entries(attributes))
				renderer.setAttribute(node, key, value);
			renderer.insert(parent, node, null);
			return node;
		},
		text(data, parent) {
			const node = renderer.createText(data);
			renderer.insert(parent, node, null);
			return node;
		},
		async frame() {
			await setup.renderOnce();
			return setup
				.captureCharFrame()
				.split("\n")
				.map((line) => line.trimEnd())
				.join("\n")
				.trimEnd();
		},
	};
}
