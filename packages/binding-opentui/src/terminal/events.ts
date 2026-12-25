import type { EventEmitter } from "node:events";

import type { KeyEvent, PasteEvent, Selection } from "@opentui/core";
import { onMount } from "svelte";

import { useRenderer } from "../app/context.ts";
import { listen } from "../app/listen.ts";

/** What `onKey` takes besides its handler. */
export interface KeyOptions {
	/**
	 * Calls the handler when a key is let go too, with `key.eventType` as `"release"`. Only a terminal
	 * with the Kitty keyboard protocol tells, and only if the renderer's config asks for it:
	 * `useKittyKeyboard: { events: true }`.
	 */
	release?: boolean;
}

/**
 * Calls `handler` with every key the terminal sends while the component is mounted, before the
 * focused element gets it; `key.preventDefault()` keeps it from that element. A key that is held
 * down comes again and again, with `key.repeated`. Call `onKey` while a component starts.
 *
 * ```ts
 * onKey((key) => {
 * 	if (key.name === "escape") close();
 * });
 * ```
 */
export function onKey(handler: (key: KeyEvent) => void, options: KeyOptions = {}): void {
	const { keyInput } = useRenderer();
	const { release = false } = options;
	listenWhileMounted(keyInput, "keypress", handler);
	if (release) {
		listenWhileMounted(keyInput, "keyrelease", handler);
	}
}

/**
 * Calls `handler` with what is pasted into the terminal while the component is mounted, before the
 * focused element gets it; `event.preventDefault()` keeps it from that element. Call it while a
 * component starts.
 *
 * ```ts
 * import { decodePasteBytes } from "@opentui/core";
 *
 * onPaste((event) => add(decodePasteBytes(event.bytes)));
 * ```
 */
export function onPaste(handler: (event: PasteEvent) => void): void {
	listenWhileMounted(useRenderer().keyInput, "paste", handler);
}

/**
 * Calls `handler` each time the user has selected text with the mouse, once the button is let go,
 * while the component is mounted. OpenTUI does not tell when a selection is cleared. Call it while
 * a component starts.
 *
 * ```ts
 * const renderer = useRenderer();
 * onSelection((selection) => renderer.copyToClipboardOSC52(selection.getSelectedText()));
 * ```
 */
export function onSelection(handler: (selection: Selection) => void): void {
	listenWhileMounted(useRenderer(), "selection", handler);
}

function listenWhileMounted<Event>(
	emitter: EventEmitter,
	event: string,
	handler: (event: Event) => void,
): void {
	onMount(() => listen(emitter, event, handler));
}
