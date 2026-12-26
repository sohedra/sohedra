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

/** `drawn`, and `frame`: what is drawn now, without the spaces and the lines after it. */
export async function drawnText<Props extends object>(
	component: Component<Props>,
	props: NoInfer<Props>,
): Promise<{ readonly setup: TestRendererSetup; readonly frame: () => Promise<string> }> {
	// Boundary: the renderer takes any props, and these are the component's own.
	const setup = await drawn(
		component as Component<Record<string, unknown>>,
		{ ...props } as Record<string, unknown>,
		60,
		24,
	);
	const frame = async () => {
		// A closed part goes in the update after the one that closed it.
		for (let i = 0; i < 2; i++) {
			flushSync();
			await setup.renderOnce();
		}
		const lines = setup.captureCharFrame().split("\n");
		return lines
			.map((line) => line.trimEnd())
			.join("\n")
			.trimEnd();
	};
	// A click lands only on what has been drawn.
	await frame();
	return { setup, frame };
}
