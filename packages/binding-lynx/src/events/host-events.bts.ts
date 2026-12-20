import type { GlobalEventEmitter } from "../common/lynx/bts/global-event-emitter.bts.ts";

/** Gets the values the host sent with the event. */
export type HostListener = (...args: never[]) => unknown;

/**
 * The native app around the page, as a target for Svelte's `on`. Its events have the names it sends
 * them by: `keyboardstatuschanged`, `onWindowResize`, or its own.
 */
export interface Host {
	addEventListener(name: string, listener: HostListener): void;
	removeEventListener(name: string, listener: HostListener): void;
}

export interface HostEventsDeps {
	emitter(): GlobalEventEmitter;
	report(error: unknown): void;
}

interface Heard {
	readonly emitter: GlobalEventEmitter;
	readonly listeners: Set<HostListener>;
	readonly run: (...args: unknown[]) => void;
}

/**
 * The page's listeners to the host's events. Lynx's emitter has one for each name, until the page
 * ends: it stops at a listener that throws, and skips the one after a listener that is removed.
 */
export class HostEvents {
	private readonly deps: HostEventsDeps;
	private readonly heard = new Map<string, Heard>();

	constructor(deps: HostEventsDeps) {
		this.deps = deps;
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
				try {
					// Boundary: the app knows what its host sends.
					listener(...(args as never[]));
				} catch (error) {
					this.deps.report(error);
				}
			}
		};
		const emitter = this.deps.emitter();
		const heard = { emitter, listeners, run };
		this.heard.set(name, heard);
		emitter.addListener(name, run);
		return heard;
	}
}
