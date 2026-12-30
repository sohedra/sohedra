// Core's Platform in the terminal, one per renderer: order, containment and focus come from the
// binding's tree, frames from the renderer, and the focus record from the renderer's focus changes.
import type { CliRenderer, Renderable } from "@opentui/core";
import {
	cachedLocale,
	Emitter,
	FocusMirror,
	type Platform,
	type Scheduler,
} from "@sohedra/primitives-core/foundation/kernel";
import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { isMouseInUse, lastPress } from "./kernel-last-press.js";
import { moveFocusOnTab } from "./kernel-tabbable.js";
import type { OpenTUITypes } from "./kernel-types.js";

const platforms = new WeakMap<CliRenderer, Platform<OpenTUITypes>>();

/**
 * One renderer frame runs every frame callback requested before it, in request order, before any
 * microtask one of them queues: OpenTUI runs its own callbacks a microtask apart.
 */
function terminalScheduler(renderer: CliRenderer): Scheduler {
	let queue: { run: (() => void) | null }[] = [];
	const runFrame = () => {
		const ran = queue;
		queue = [];
		// As the browser's frames do, one callback's error stops none of the others.
		let failure: { error: unknown } | undefined;
		for (const entry of ran) {
			try {
				entry.run?.();
			} catch (error) {
				failure ??= { error };
			}
		}
		if (failure) throw failure.error;
	};
	return {
		timeout(callback, ms) {
			const handle = setTimeout(callback, ms);
			return () => clearTimeout(handle);
		},
		frame(callback) {
			const entry: { run: (() => void) | null } = { run: callback };
			if (queue.push(entry) === 1) renderer.requestAnimationFrame(runFrame);
			return () => {
				entry.run = null;
			};
		},
		microtask(callback) {
			let live = true;
			queueMicrotask(() => {
				if (live) callback();
			});
			return () => {
				live = false;
			};
		},
		// OpenTUI's events carry no time: a part reads `now()` when one arrives.
		now: () => performance.now(),
	};
}

const terminalLocale = cachedLocale({
	numberFormat: (locales, options) =>
		new Intl.NumberFormat(locales as Intl.LocalesArgument, options as Intl.NumberFormatOptions),
	collator: (locales, options) =>
		new Intl.Collator(locales as Intl.LocalesArgument, options as Intl.CollatorOptions),
});

const tree = {
	contains: (
		ancestor: OpenTUIElement | null | undefined,
		node: OpenTUIElement | null | undefined,
	) => ancestor != null && ancestor.contains(node),
};

/** The platform of the terminal `renderer` draws on, made on the first call. */
export function terminalPlatform(renderer: CliRenderer): Platform<OpenTUITypes> {
	const made = platforms.get(renderer);
	if (made) return made;
	const scheduler = terminalScheduler(renderer);
	const record = new FocusMirror<OpenTUITypes>({ scheduler, tree });
	// OpenTUI reports a focus move before the focused renderable's own `focused` event, as the web
	// does. Focus shows only for one who uses the keys, wherever it came from: a press
	// gives it, and so does a popup that closes after one.
	renderer.on("focused_renderable", (renderable: Renderable | null) =>
		record.moved({ element: elementOf(renderable), visible: !isMouseInUse(renderer) }),
	);
	renderer.on("focus", () => record.appFocusChanged(true));
	renderer.on("blur", () => record.appFocusChanged(false));
	// One listener for every collection: Node.js warns of a leak at the eleventh.
	const layouts = new Emitter<{ changed: undefined }>();
	renderer.root.on("layout-changed", () => layouts.emit("changed", undefined));
	const platform: Platform<OpenTUITypes> = {
		scheduler,
		order: {
			compare: (a, b) => a.compareOrder(b),
			// OpenTUI tells of a new layout, which every move makes, and of no move itself.
			observe: (elements, moved) =>
				layouts.on("changed", () => {
					const isMoved = elements.some(
						(element, index) => index > 0 && elements[index - 1]!.compareOrder(element) > 0,
					);
					if (isMoved) moved();
				}),
		},
		tree,
		focus: {
			focus(target, options) {
				target.focus();
				if (!options?.select) return;
				// Boundary: only OpenTUI's text fields have a text to select.
				(target.renderable as { selectAll?(): boolean } | null)?.selectAll?.();
			},
			record,
		},
		locale: terminalLocale,
		form: { requestSubmit() {} },
		events: { none: () => undefined },
	};
	platforms.set(renderer, platform);
	moveFocusOnTab(renderer);
	return platform;
}

/** The platform of the app the component runs in. Call it while a component starts. */
export function usePlatform(): Platform<OpenTUITypes> {
	const renderer = useRenderer();
	// Told apart from a key, a press gives focus that doesn't show.
	lastPress(renderer);
	return terminalPlatform(renderer);
}
