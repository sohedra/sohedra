import type { Component } from "svelte";

import { decodeToMainThread } from "../../shared/messages/messages.ts";
import type { Patch, ToMainThreadParams } from "../../shared/messages/messages.ts";
import type { HostData } from "../../shared/page/host.ts";
import type { PageProps } from "../../shared/page/mount-page.ts";
import { guard, reportTo } from "../../shared/page/report.ts";
import { pageElements } from "../elements/element-stores.ts";
import type { PageElements, PageElementsLynx } from "../elements/element-stores.ts";
import { drawFirstFrame } from "../first-frame.ts";
import type { ElementFunctions, FlushOptions, EngineElement } from "../lynx/element-functions.ts";
import type { MainThreadLynx, RunWorklet } from "../lynx/lynx.ts";
import { RunMainThread } from "./run.ts";
import type { RunMainThreadLynx } from "./run.ts";

/** What the main thread's page uses of `lynx`. */
export type PageMainThreadLynx = Pick<MainThreadLynx, "__globalProps" | "getEngine" | "getNative"> &
	RunMainThreadLynx;

/** The main thread's global object: Lynx's functions, and where the page puts those Lynx calls. */
export type MainThreadGlobals = PageElementsLynx &
	Pick<ElementFunctions, "__CreatePage" | "__FlushElementTree">;

/** The main thread's half of a page: from the engine's first render until the view is destroyed. */
export class PageMainThread {
	private readonly lynx: PageMainThreadLynx;
	private readonly globals: MainThreadGlobals;
	private readonly component: Component<PageProps>;
	private readonly props: PageProps;
	private readonly elements: PageElements;
	/** The data the engine rendered the page with. */
	initData: HostData = {};
	private root: EngineElement | undefined;
	/** The app's current run, from the engine's first render until the page's end. */
	private run: RunMainThread | undefined;
	/** The current run's number. The host may reload the page before the engine renders it. */
	runNumber = 0;
	/** The run on screen: until the current one's first patch, the one before. */
	private shown: RunMainThread | undefined;
	/** Messages that came before the engine rendered the page. */
	private beforeRender: ToMainThreadParams[] = [];
	/** Whether the tree is flushed once the running code is done. */
	private flushes = false;

	constructor(
		lynx: PageMainThreadLynx,
		globals: MainThreadGlobals,
		component: Component<PageProps>,
		props: PageProps,
	) {
		this.lynx = lynx;
		this.globals = globals;
		this.component = component;
		this.props = props;
		this.elements = pageElements(
			globals,
			() => this.flushLater(),
			(error) => reportTo(lynx, error),
		);
	}

	get globalProps(): HostData {
		return this.lynx.__globalProps ?? {};
	}

	get runWorklet(): RunWorklet {
		return this.elements.functions.runWorklet;
	}

	/** The engine rendered the page; it flushes the tree itself after this. */
	onRenderPage(data: HostData): void {
		if (this.run !== undefined) return;
		this.initData = data;
		const run = this.startRun();
		const early = this.beforeRender;
		this.beforeRender = [];
		let dataUpdated = false;
		for (const params of early) {
			guard(this.lynx, () => {
				const patch = this.patchFor(run, params);
				if (patch === undefined) return;
				this.show(run, patch.ops);
				if (patch.dataUpdated === true) {
					dataUpdated = true;
				}
			});
		}
		// The engine flushes once this returns; the flag joins that flush (`renderer_functions.cc:5788`).
		if (dataUpdated) {
			this.flushIfRendered({ triggerDataUpdated: true });
		}
		// After a reload the background doesn't wait for a first frame: its first patch has the whole app.
		if (run.number === 0 && !run.failed) {
			this.drawFirstFrame(run);
		}
		if (early.length > 0) {
			this.globals.requestAnimationFrame(() => run.flushed());
		}
	}

	onMessage(params: ToMainThreadParams): void {
		const { run } = this;
		if (run === undefined) {
			this.beforeRender.push(params);
			return;
		}
		guard(this.lynx, () => {
			const patch = this.patchFor(run, params);
			if (patch === undefined) return;
			this.show(run, patch.ops);
			this.flush(patch.dataUpdated === true ? { triggerDataUpdated: true } : {});
			run.flushed();
		});
	}

	/** The host reloads the page or gives it new data. Either way the element tree is flushed. */
	onUpdatePage(options: object): void {
		if ("reloadTemplate" in options && options.reloadTemplate === true) {
			this.runNumber++;
			if (this.run !== undefined) {
				this.run.end();
				this.startRun();
			}
		}
		this.flushIfRendered(options);
	}

	/** The engine sends new global props to run the main thread's pipeline: the page flushes. */
	onUpdateGlobalProps(): void {
		this.flushIfRendered({});
	}

	onDestroy(): void {
		this.run?.end();
		this.run = undefined;
		this.beforeRender = [];
		guard(this.lynx, () => this.clearScreen());
	}

	/** Makes the current run, whose elements are off screen until something is shown of it. */
	private startRun(): RunMainThread {
		const { elements, globals, lynx } = this;
		this.root ??= globals.__CreatePage("0", 0);
		const run = new RunMainThread(this.runNumber, lynx, globals, this.root, elements);
		this.run = run;
		return run;
	}

	/** Draws the first frame into the run's tree, which its patches then change. */
	private drawFirstFrame(run: RunMainThread): void {
		// Empty when the frame fails: the background waits until it hears of it either way.
		let markup = "";
		guard(this.lynx, () => {
			const frame = drawFirstFrame(this.component, this.props);
			this.show(run, frame.ops);
			markup = frame.markup;
		});
		run.send({ t: "drawn", markup });
	}

	/**
	 * The patch in `params`, when it is `run`'s and has something to show. One saying that the run
	 * failed takes its first frame off; without one, the screen keeps what the run before shows.
	 */
	private patchFor(run: RunMainThread, params: ToMainThreadParams): Patch | undefined {
		const message = decodeToMainThread(params);
		if (message.run !== run.number) return undefined;
		// Boundary: the background's page is the only sender to the main thread.
		const patch = message as typeof message & Patch;
		if (patch.notStarted !== true) return patch;
		run.failed = true;
		if (this.shown === run) {
			// Nothing on its first frame would ever answer.
			this.clearScreen();
			this.flush({});
		}
		return undefined;
	}

	/**
	 * Applies `ops` to `run`'s elements. The first take the place of what the run before shows, in the
	 * same flush, so no empty frame comes between.
	 */
	private show(run: RunMainThread, ops: readonly unknown[]): void {
		if (this.shown !== run) {
			this.clearScreen();
			this.shown = run;
		}
		run.tree.apply(ops);
	}

	private clearScreen(): void {
		const { shown } = this;
		this.shown = undefined;
		shown?.tree.clear();
	}

	/** The flush of what isn't a patch. Before the engine renders the page there is nothing to flush. */
	private flushIfRendered(options: FlushOptions): void {
		if (this.run !== undefined) {
			guard(this.lynx, () => this.flush(options));
		}
	}

	private flush(options: FlushOptions): void {
		this.globals.__FlushElementTree(this.root, options);
	}

	/** Flushes once for all that a main-thread function changes. */
	private flushLater(): void {
		if (this.flushes) return;
		this.flushes = true;
		void Promise.resolve().then(() => {
			this.flushes = false;
			this.flushIfRendered({});
		});
	}
}
