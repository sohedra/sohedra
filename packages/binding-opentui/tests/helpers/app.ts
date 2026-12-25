import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync } from "svelte";
import type { Component } from "svelte";
import { onTestFinished } from "vitest";

import { render } from "../../src/index.ts";
import type { RenderedApp } from "../../src/index.ts";

declare global {
	/** The component of this source, which `inline-components.ts` compiles. */
	// oxlint-disable-next-line typescript/no-explicit-any -- its props and exports are in the source
	function svelte(source: TemplateStringsArray): Component<any, any>;
}

// oxlint-disable-next-line typescript/no-explicit-any -- what the test's component exports
export interface TestApp extends RenderedApp<any> {
	setup: TestRendererSetup;
	/** The frame after a render, without the spaces and empty lines at its ends. */
	frame(): Promise<string>;
}

export async function testRenderer(width = 30, height = 8): Promise<TestRendererSetup> {
	const setup = await createTestRenderer({ width, height });
	onTestFinished(() => setup.dispose());
	return setup;
}

/** The app of `component` on a test renderer of its own, which ends with the test. */
export async function start(
	component: Component,
	props: Record<string, unknown> = {},
	size: { width?: number; height?: number } = {},
): Promise<TestApp> {
	const setup = await testRenderer(size.width, size.height);
	const app = await render(component, { renderer: setup.renderer, props });
	return { ...app, setup, frame: () => frameOf(setup) };
}

export async function frameOf(setup: TestRendererSetup): Promise<string> {
	flushSync();
	await setup.renderOnce();
	const lines = setup.captureCharFrame().split("\n");
	return lines
		.map((line) => line.trimEnd())
		.join("\n")
		.trimEnd();
}
