import type { KeyEvent, Renderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererOptions, TestRendererSetup } from "@opentui/core/testing";
import { stringifyKeySequence } from "@opentui/keymap";
import type { Keymap } from "@opentui/keymap";
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui";
import type { Component } from "svelte";
import { expect, onTestFinished } from "vitest";

import { render } from "../../../src/index.ts";
import type { RenderedApp } from "../../../src/index.ts";
import { frameOf } from "../../helpers/app.ts";

type TestKeymap = Keymap<Renderable, KeyEvent>;

// oxlint-disable-next-line typescript/no-explicit-any -- what the test's component exports
export interface KeymapApp extends RenderedApp<any> {
	setup: TestRendererSetup;
	keymap: TestKeymap;
	/** Applies what changed, and returns the frame. */
	frame(): Promise<string>;
	press(key: string, modifiers?: { ctrl?: boolean }): void;
	/** Presses a key, then applies what changed. */
	step(key: string, modifiers?: { ctrl?: boolean }): Promise<void>;
	/** The pending sequence as a hint shows it. */
	pending(): string;
	/** The active keys with the description of their command. */
	active(): string;
}

/**
 * The app of `component`, which gets a keymap of its renderer as the prop `keymap`. The test fails
 * when the keymap reported an error or a warning, up to the end of the app.
 */
export async function startKeymap(
	component: Component,
	options: {
		props?: Record<string, unknown>;
		renderer?: TestRendererOptions;
		addons?(keymap: TestKeymap, setup: TestRendererSetup): void;
	} = {},
): Promise<KeymapApp> {
	const problems: string[] = [];
	// Runs after the renderer's end, as hooks run in reverse.
	onTestFinished(() => expect(problems).toEqual([]));
	const setup = await createTestRenderer({ width: 30, height: 8, ...options.renderer });
	onTestFinished(() => setup.dispose());
	const keymap = createDefaultOpenTuiKeymap(setup.renderer);
	keymap.on("warning", ({ message }) => problems.push(message));
	keymap.on("error", ({ message }) => problems.push(message));
	options.addons?.(keymap, setup);

	const app = await render(component, {
		renderer: setup.renderer,
		props: { ...options.props, keymap },
	});
	const press: KeymapApp["press"] = (key, modifiers) => setup.mockInput.pressKey(key, modifiers);
	return {
		...app,
		setup,
		keymap,
		frame: () => frameOf(setup),
		press,
		async step(key, modifiers) {
			press(key, modifiers);
			await frameOf(setup);
		},
		pending: () => stringifyKeySequence(keymap.getPendingSequence(), { preferDisplay: true }),
		active: () =>
			keymap
				.getActiveKeys({ includeMetadata: true })
				.map(({ display, bindingAttrs }) => `${display}=${String(bindingAttrs?.["desc"])}`)
				.sort()
				.join(","),
	};
}
