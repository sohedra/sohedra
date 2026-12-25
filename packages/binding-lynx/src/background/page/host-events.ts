import { guard } from "../../shared/page/report.ts";
import type { BackgroundLynx, GlobalEventEmitter } from "../lynx/lynx.ts";

/** Gets the values the host sent with the event. */
// oxlint-disable-next-line typescript/no-explicit-any -- the app knows what its host sends
export type HostListener = (...args: any[]) => unknown;

/**
 * The native app around the page, as a target for Svelte's `on`. Its events have the names it sends
 * them by: `keyboardstatuschanged`, `onWindowResize`, or its own.
 */
export interface Host {
	readonly [Symbol.toStringTag]: "Host";
	addEventListener(name: string, listener: HostListener): void;
	removeEventListener(name: string, listener: HostListener): void;
}

export type HostEventsLynx = Pick<BackgroundLynx, "getJSModule" | "reportError">;

interface Heard {
	readonly emitter: GlobalEventEmitter;
	readonly listeners: Set<HostListener>;
	readonly run: (...args: unknown[]) => void;
}

/**
 * The page's listeners to the host's events. Lynx's emitter has one for each name, until the page
 * ends: it stops at a listener that throws, and skips the one after a listener that is removed.
 *
 * @workaround emitter-stops kind=lynx-bug delete-when="Lynx's emitter runs every listener, also when one throws or is removed"
 */
export class HostEvents {
	private readonly lynx: HostEventsLynx;
	private readonly heard = new Map<string, Heard>();

	constructor(lynx: HostEventsLynx) {
		this.lynx = lynx;
	}

	add(name: string, listener: HostListener): void {
		const heard = this.heard.get(name) ?? this.hear(name);
		heard.listeners.add(listener);
	}

	remove(name: string, listener: HostListener): void {
		this.heard.get(name)?.listeners.delete(listener);
	}

	/** The page ended: nothing of it is called anymore. */
	end(): void {
		for (const [name, { emitter, run }] of this.heard) {
			emitter.removeListener(name, run);
		}
	}

	private hear(name: string): Heard {
		const listeners = new Set<HostListener>();
		const run = (...args: unknown[]): void => {
			// A copy: a listener may add or remove others.
			const called = [...listeners];
			for (const listener of called) {
				// Boundary: the app knows what its host sends.
				guard(this.lynx, () => listener(...(args as never[])));
			}
		};
		const emitter = this.lynx.getJSModule("GlobalEventEmitter");
		const heard = { emitter, listeners, run };
		this.heard.set(name, heard);
		emitter.addListener(name, run);
		return heard;
	}
}
