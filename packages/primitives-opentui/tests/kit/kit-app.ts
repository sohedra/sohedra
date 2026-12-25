// A component drawn in a test: mounted with the binding's `render` on OpenTUI's test renderer,
// which is destroyed when the test finishes.
import {
	createTestRenderer,
	type TestRendererOptions,
	type TestRendererSetup,
} from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";
import { flushSync, type Component } from "svelte";
import { onTestFinished } from "vitest";

/**
 * Draws `component` with `props` on a fresh test renderer of `width` by `height` cells, made with
 * `options`.
 */
export async function drawn<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
	width = 40,
	height = 8,
	options: TestRendererOptions = {},
): Promise<TestRendererSetup> {
	const setup = await createTestRenderer({ ...options, width, height });
	onTestFinished(() => setup.dispose());
	await render(component, { renderer: setup.renderer, props });
	flushSync();
	return setup;
}
