import { flushSync } from "svelte";
import type { Component } from "svelte";

import { TestEngine } from "./kit-engine.ts";
import type { TestElement } from "./kit-engine.ts";
import { reactiveProps } from "./kit-props.svelte.ts";
import { endThreads, joinThreads } from "./kit-threads.ts";
import type { Threads } from "./kit-threads.ts";

/** A Svelte page running on both threads, on the test engine. */
export class TestPage<Props extends Record<string, unknown>> {
	readonly engine: TestEngine = new TestEngine();
	private readonly props: Props;
	private readonly threads: Threads;

	constructor(App: Component<Props>, initial: Props) {
		this.props = reactiveProps(initial);
		this.threads = joinThreads({
			engine: this.engine,
			App: App as unknown as Component<Record<string, unknown>>,
			props: this.props,
		});
		this.threads.renderPage();
	}

	/** The elements' development warnings: text outside a text element, a crowded scroll view. */
	get warnings(): string[] {
		return this.threads.warnings;
	}

	/** The page's elements on the engine, as markup. */
	markup(): string {
		return this.engine.markup();
	}

	/** How many elements the engine made since the page started. */
	made(): number {
		return this.engine.made;
	}

	/** What either thread reported. */
	errors(): unknown[] {
		return [...this.threads.reported.background, ...this.threads.reported.mainThread];
	}

	/** Changes props, runs what read them, and sends the patch at once, as the background does after Svelte's batch. */
	update(changes: Partial<Props>): void {
		this.change(changes);
		this.threads.sendNow();
	}

	/** Changes props and runs what read them; the patch goes out with the next one. */
	change(changes: Partial<Props>): void {
		Object.assign(this.props, changes);
		flushSync();
	}

	/** The platform sends `target` the event `name`; what its handlers changed goes out later. */
	fire(target: TestElement, name: string, detail: object = {}): void {
		for (const { handlerName, data } of this.engine.deliver(target, name, detail)) {
			this.threads.publishEvent(handlerName, data);
		}
	}

	/** Lets queued patches go out and the main thread's frames run, until calls are answered. */
	async settle(): Promise<void> {
		// A patch goes out after a microtask, a UI method answers two frames after its flush.
		for (let frame = 0; frame < 3; frame++) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			this.threads.runFrame();
		}
		await new Promise((resolve) => setTimeout(resolve, 0));
	}

	/**
	 * Runs the main thread's next frame; the background's answer to what it asks comes at once, or with
	 * the next patch.
	 */
	frame({ answers = true }: { readonly answers?: boolean } = {}): void {
		this.threads.runFrame();
		if (answers) {
			this.threads.sendNow();
		}
	}

	/** How many list rows the main thread asked the background to write whole. */
	rowsAsked(): number {
		return this.threads.toBackground.flatMap((sent) => (sent.t === "rows" ? sent.ids : [])).length;
	}

	/** Runs the main thread's next frame. */
	runFrame(): void {
		this.threads.runFrame();
	}

	reload(): void {
		this.threads.reload();
	}

	/** The view is destroyed. */
	destroy(): void {
		this.threads.destroy();
	}
}

export const endPages: () => void = endThreads;

/** Mounts `App` with `props` as the page's root and shows its first patch. */
export function mountPage<Props extends Record<string, unknown>>(
	App: Component<Props>,
	initial: Props,
): TestPage<Props> {
	return new TestPage(App, initial);
}
