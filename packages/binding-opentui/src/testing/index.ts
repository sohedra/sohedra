import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererOptions, TestRendererSetup } from "@opentui/core/testing";
import { tick } from "svelte";
import type { Component } from "svelte";

import { render } from "../index.ts";
import type { RenderedApp, RenderOptions } from "../index.ts";

// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own bound of a component's props
type Bag = Record<string, any>;

/** What `testRender` takes: what `render` does, with the options of a test renderer. */
export type TestRenderOptions<Props extends Bag = Bag> = Omit<RenderOptions<Props>, "renderer"> & {
	/** The test renderer's options, such as its `width` and `height` in cells. */
	renderer?: TestRendererOptions;
};

/** An app that `testRender` started, with everything OpenTUI's `createTestRenderer` returns. */
export interface TestApp<Exports extends Bag = Bag>
	extends TestRendererSetup, Omit<RenderedApp<Exports>, "renderer"> {
	/** Applies the state changes so far, then draws a frame. */
	renderOnce(): Promise<void>;
	/** Unmounts the app and destroys its renderer. `await using app = …` calls it for you. */
	dispose(): Promise<void>;
}

/**
 * Renders a component on a renderer that draws in memory, for a test. It returns what OpenTUI's
 * `createTestRenderer` does (`mockInput`, `mockMouse`, `resize`, `captureCharFrame`) and what
 * `render` does (`exports`, `unmount`). Compile the test's components with the same plugin or loader
 * as the app's.
 *
 * ```ts
 * import { testRender } from "@sohedra/svelte-opentui/testing";
 *
 * test("counts", async () => {
 * 	await using app = await testRender(Counter, { renderer: { width: 20, height: 3 } });
 * 	app.mockInput.pressKey("+");
 * 	await app.renderOnce();
 * 	expect(app.captureCharFrame()).toContain("1");
 * });
 * ```
 */
export async function testRender<Props extends Bag, Exports extends Bag>(
	// oxlint-disable-next-line typescript/no-explicit-any -- as `render`: whatever its bindings are
	component: Component<Props, Exports, any>,
	...[options]: {} extends NoInfer<Props>
		? [options?: TestRenderOptions<NoInfer<Props>>]
		: [options: TestRenderOptions<NoInfer<Props>>]
): Promise<TestApp<Exports>> {
	const setup = await createTestRenderer(options?.renderer ?? {});
	const { renderer } = setup;
	let app: RenderedApp<Exports>;
	try {
		// Boundary: TypeScript can't tell that these are the same options with another renderer.
		const given = { ...options, renderer } as never;
		app = await render<Props, Exports>(component, given);
	} catch (error) {
		await setup.dispose();
		throw error;
	}

	const dispose = async (): Promise<void> => {
		try {
			await app.unmount();
		} finally {
			await setup.dispose();
		}
	};
	return {
		...setup,
		exports: app.exports,
		unmount: app.unmount,
		async renderOnce() {
			// Svelte applies the changes, and the binding destroys the objects of what it removed.
			await tick();
			await setup.renderOnce();
		},
		dispose,
		[Symbol.asyncDispose]: dispose,
	};
}
