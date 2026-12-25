import type { CliRenderer, TerminalCapabilities, ThemeMode } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";
import { createSubscriber } from "svelte/reactivity";

import { elementOf, useRenderer } from "../app/context.ts";

/**
 * What an app knows of its terminal. Each fact is state: an effect, a `$derived` or the markup that
 * reads it runs again when it changes.
 */
export interface Terminal {
	/** The columns the app draws on. */
	readonly width: number;
	/** The rows the app draws on; with a split footer, those of the footer. */
	readonly height: number;
	/** `"dark"` or `"light"`; null until the terminal tells, and some never do. */
	readonly themeMode: ThemeMode | null;
	/** Whether the terminal's window has focus; null until the terminal tells. */
	readonly hasFocus: boolean | null;
	/** What the terminal can do. Its replies come one by one, so this changes while the app starts. */
	readonly capabilities: TerminalCapabilities | null;
	/** The element with focus, which gets the keys; null when no element of an app has it. */
	readonly focusedElement: OpenTUIElement | null;
}

/** One for each renderer, so that a hundred components that read the size add one listener. */
const terminals = new WeakMap<CliRenderer, Terminal>();

/**
 * What the app knows of its terminal, as state: its size, its theme, its focus. Call it while a
 * component starts, and read the facts from the object: destructured, they no longer change.
 *
 * ```svelte
 * <script lang="ts">
 *   import { useTerminal } from "@sohedra/svelte-opentui";
 *
 *   const terminal = useTerminal();
 * </script>
 *
 * <box flexDirection={terminal.width > 80 ? "row" : "column"}>…</box>
 * ```
 */
export function useTerminal(): Terminal {
	const renderer = useRenderer();
	let terminal = terminals.get(renderer);
	if (terminal === undefined) {
		terminal = terminalOf(renderer);
		terminals.set(renderer, terminal);
	}
	return terminal;
}

function terminalOf(renderer: CliRenderer): Terminal {
	const readsSize = subscriber(renderer, "resize");
	const readsTheme = subscriber(renderer, "theme_mode");
	const readsFocus = subscriber(renderer, "focus", "blur");
	const readsCapabilities = subscriber(renderer, "capabilities");
	const readsFocusedElement = subscriber(renderer, "focused_renderable");
	return {
		get width() {
			readsSize();
			return renderer.width;
		},
		get height() {
			readsSize();
			return renderer.height;
		},
		get themeMode() {
			readsTheme();
			return renderer.themeMode;
		},
		get hasFocus() {
			readsFocus();
			// Boundary: OpenTUI has no getter for it. Terminals may tell while the renderer is made, before
			// an app can listen.
			return renderer["_terminalFocusState"] as boolean | null;
		},
		get capabilities() {
			readsCapabilities();
			return renderer.capabilities;
		},
		get focusedElement() {
			readsFocusedElement();
			return elementOf(renderer.currentFocusedRenderable);
		},
	};
}

/** Makes what reads a fact run again on each of `events`; it listens only while something does. */
function subscriber(renderer: CliRenderer, ...events: string[]): () => void {
	return createSubscriber((update) => {
		// An {#each} focuses an element while it inserts it, and Svelte allows no change to state there,
		// unless it is untracked.
		const changed = (): void => untrack(update);
		for (const event of events) {
			renderer.on(event, changed);
		}
		return () => {
			for (const event of events) {
				renderer.off(event, changed);
			}
		};
	});
}
