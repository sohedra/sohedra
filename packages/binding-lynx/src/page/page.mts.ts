import type { Component } from "svelte";

import type {
	ElementFunctions,
	FlushOptions,
	LynxElement,
} from "../common/lynx/mts/element-functions.mts.ts";
import type { MainThreadLynx } from "../common/lynx/mts/lynx.mts.ts";
import type { RunWorklet } from "../common/lynx/mts/run-worklet.mts.ts";
import { encodeToBackground } from "../common/protocol/to-background.ts";
import { decodeToMainThread, TO_MAIN_THREAD_METHOD } from "../common/protocol/to-main-thread.ts";
import type { ToMainThreadParams } from "../common/protocol/to-main-thread.ts";
import { Animations } from "../elements/animations.mts.ts";
import { CodeStyles } from "../elements/code-styles.mts.ts";
import type { CodeStylesLynx } from "../elements/code-styles.mts.ts";
import { ElementTreeMainThread, setAttribute } from "../elements/element-tree.mts.ts";
import type { ElementTreeLynx, PageElements } from "../elements/element-tree.mts.ts";
import { Flattening } from "../elements/flattening.mts.ts";
import type { InputFields } from "../elements/inputs.mts.ts";
import { CLOSED } from "../events/keyboard.svelte.ts";
import type { KeyboardState } from "../events/keyboard.svelte.ts";
import { drawFirstFrame } from "../first-frame/first-frame.mts.ts";
import type { MainThreadElementLynx } from "../functions/element.mts.ts";
import { MainThreadFunctions, MountFunctions } from "../functions/functions.mts.ts";
import { CallQueues } from "./call-queues.mts.ts";
import { CurrentPage } from "./current-page.ts";
import { flushOptions, updatePageOptions } from "./engine-options.mts.ts";
import type { GlobalProps, InitData, PageValue } from "./host-values.svelte.ts";
import { PageLifetime } from "./lifetime.ts";
import type { Mount } from "./lifetime.ts";
import { replyMessage } from "./messages.ts";
import type { Patch, ToBackgroundMessage } from "./messages.ts";
import { WaitingCalls } from "./waiting-calls.ts";

/** What the main thread's page uses of `lynx`. */
export type PageMainThreadLynx = Pick<
	MainThreadLynx,
	"__globalProps" | "getEngine" | "getNative" | "getJSContext" | "reportError"
>;

/** The main thread's global object: Lynx's functions, and where the page puts those Lynx calls. */
export type MainThreadGlobals = ElementTreeLynx &
	CodeStylesLynx &
	MainThreadElementLynx &
	Pick<ElementFunctions, "__CreatePage" | "__ElementAnimate" | "__FlushElementTree"> & {
		requestAnimationFrame(callback: () => void): number;
	};

const current = new CurrentPage<PageMainThread>();

/**
 * Starts the main thread's page, and listens to Lynx for it. A second start while a page runs is
 * reported.
 */
export function startMainThread(
	lynx: PageMainThreadLynx,
	globals: MainThreadGlobals,
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): PageMainThread | undefined {
	const started = current.start({
		makePage: () => new PageMainThread(lynx, globals, component, props),
		report: (error) => reportTo(lynx, error),
	});
	if (started === undefined) return undefined;

	const engine = lynx.getEngine();
	engine.addEventListener("__RenderPage", ({ data: [data] }) => {
		current.forward((page) => page.onRenderPage(data ?? {}));
	});
	engine.addEventListener("__UpdatePage", (event) => {
		const options = updatePageOptions(event.data);
		current.forward((page) => page.onUpdatePage(options));
	});
	// Without a listener for these two, the engine calls a global of the name instead
	// (`core/renderer/template_assembler.h`), which the page doesn't define.
	engine.addEventListener("__UpdateGlobalProps", () => {
		current.forward((page) => page.onUpdateGlobalProps());
	});
	engine.addEventListener("__RemoveComponents", () => {});
	// The engine calls it by name when the host asks for the page's data, which the background holds.
	setGlobal(globals, "getPageData", () => null);
	// The engine calls it by name with the host's data, which it keeps when this returns no object.
	setGlobal(globals, "processData", () => null);
	// The engine calls it by name with what a main-thread function was bound with.
	setGlobal(globals, "runWorklet", started.runWorklet);
	lynx.getNative().addEventListener("__DestroyLifetime", () => {
		current.end((page) => page.onDestroy());
	});
	setGlobal(globals, TO_MAIN_THREAD_METHOD, (params: ToMainThreadParams) => {
		current.forward((page) => page.onMessage(params));
	});
	return started;
}

/** A first frame has nothing of what `mount` shows: effects and event handlers call it. */
export function mount(): never {
	throw new Error("mount works in effects and event handlers, not as a component is made.");
}

export function unmount(): void {}

/** The host's events go to the background: a first frame hears none. */
export const host = {
	addEventListener(): void {},
	removeEventListener(): void {},
};

/** Closed in every first frame: the background hears of the keyboard. */
export const keyboard: PageValue<KeyboardState> = { current: CLOSED };

/** The data the first frame is drawn from. */
export const initData: PageValue<InitData> = {
	get current() {
		return current.read((page) => page.initData) ?? {};
	},
};

export const globalProps: PageValue<GlobalProps> = {
	get current() {
		return current.read((page) => page.globalProps) ?? {};
	},
};

/** Lynx tells nothing of these before the page is on screen. */
export const innerWidth: PageValue<number | undefined> = { current: undefined };
export const innerHeight: PageValue<number | undefined> = { current: undefined };
export const fontScale: PageValue<number | undefined> = { current: undefined };

/** The main thread's half of a page: from the engine's first render until the view is destroyed. */
export class PageMainThread {
	private readonly lynx: PageMainThreadLynx;
	private readonly globals: MainThreadGlobals;
	private readonly component: Component<Record<string, unknown>>;
	private readonly props: Record<string, unknown>;
	private readonly lifetime: PageLifetime;
	private readonly elements: PageElements;
	/** The data the engine rendered the page with. */
	initData: InitData = {};
	private root: LynxElement | undefined;
	private readonly trees = new ShownAndNextTrees();
	/** Whether the tree is flushed once the running code is done. */
	private flushes = false;
	/** Messages that came before the engine rendered the page. */
	private beforeRender: ToMainThreadParams[] = [];
	/** The mount that failed on the background: nothing of it applies. */
	private notStarted: Mount | undefined;
	/** The mount whose first frame is on screen. */
	private drawn: Mount | undefined;
	/** The current mount's calls. */
	private calls: CallQueues | undefined;

	constructor(
		lynx: PageMainThreadLynx,
		globals: MainThreadGlobals,
		component: Component<Record<string, unknown>>,
		props: Record<string, unknown>,
	) {
		this.lynx = lynx;
		this.globals = globals;
		this.component = component;
		this.props = props;
		const flattening = new Flattening(globals);
		const codeStyles = new CodeStyles(globals);
		const inputs: InputFields = new WeakMap();
		const animations = new Animations({
			lynx: globals,
			flattening,
			hear: (element, event, around) => functions.hear(element, event, around),
			changed: () => this.flushLater(),
		});
		const functions = new MainThreadFunctions({
			lynx: globals,
			flattening,
			codeStyles,
			inputs,
			animations,
			setAttribute: (element, name, value) => {
				setAttribute(globals, { flattening, codeStyles }, element, name, value);
			},
			changed: () => this.flushLater(),
			nextFrame: (run) => void globals.requestAnimationFrame(run),
			report: (error) => this.report(error),
		});
		this.elements = { flattening, codeStyles, inputs, animations, functions };
		this.lifetime = new PageLifetime({
			startMount: (mount) => this.startMount(mount),
			report: (error) => this.report(error),
		});
	}

	get mountNumber(): number {
		return this.lifetime.currentMount.number;
	}

	get globalProps(): GlobalProps {
		return this.lynx.__globalProps ?? {};
	}

	get runWorklet(): RunWorklet {
		return this.elements.functions.runWorklet;
	}

	/** The engine rendered the page; it flushes the tree itself after this. */
	onRenderPage(data: InitData): void {
		if (!this.lifetime.waiting) return;
		this.initData = data;
		this.lifetime.start();
		const early = this.beforeRender;
		this.beforeRender = [];
		let dataUpdated = false;
		for (const params of early) {
			this.lifetime.guard(() => {
				const patch = this.patchToShow(params);
				if (patch === undefined) return;
				this.trees.apply(patch.ops);
				if (patch.dataUpdated === true) {
					dataUpdated = true;
				}
			});
		}
		// The engine flushes once this returns; the flag joins that flush (`renderer_functions.cc:5788`).
		if (dataUpdated) {
			this.lifetime.guard(() => this.flush({ triggerDataUpdated: true }));
		}
		if (this.notStarted === undefined) {
			this.drawFirstFrame();
		}
		const calls = this.calls;
		if (early.length > 0) {
			this.globals.requestAnimationFrame(() => calls?.flushed());
		}
	}

	onMessage(params: ToMainThreadParams): void {
		if (this.lifetime.ended) return;
		if (this.lifetime.waiting) {
			this.beforeRender.push(params);
			return;
		}
		this.lifetime.guard(() => {
			const patch = this.patchToShow(params);
			if (patch === undefined) return;
			this.trees.apply(patch.ops);
			this.flush(flushOptions(patch));
			this.calls?.flushed();
		});
	}

	/** The host reloads the page or gives it new data. Either way the element tree is flushed. */
	onUpdatePage(options: object): void {
		if (this.lifetime.ended) return;
		const reloads = "reloadTemplate" in options && options.reloadTemplate === true;
		if (reloads) {
			this.lifetime.reload();
		}
		if (this.lifetime.running) {
			this.lifetime.guard(() => this.flush(options));
		}
	}

	/** The engine sends new global props to run the main thread's pipeline: the page flushes. */
	onUpdateGlobalProps(): void {
		if (!this.lifetime.running) return;
		this.lifetime.guard(() => this.flush({}));
	}

	onDestroy(): void {
		if (this.lifetime.ended) return;
		this.lifetime.end();
		this.beforeRender = [];
		this.lifetime.guard(() => this.trees.dropShown());
	}

	/** A mount gets a tree of its own, off screen. */
	private startMount(mount: Mount): void {
		const send = (message: ToBackgroundMessage): void => {
			this.lifetime.guard(() => this.send(message, mount.number));
		};
		const calls = new CallQueues({
			requestAnimationFrame: (callback) => this.globals.requestAnimationFrame(callback),
			reply: (call, answer) => send(replyMessage(call, answer)),
		});
		this.calls = calls;
		mount.teardowns.defer(() => calls.drop());
		const ofBackground = new WaitingCalls();
		mount.teardowns.defer(() => ofBackground.abandon());
		this.root ??= this.globals.__CreatePage("0", 0);
		const { globals, root, elements } = this;
		const tree = new ElementTreeMainThread(globals, root, calls, elements, {
			report: (error) => this.report(error),
			nextFrame: (run) => void globals.requestAnimationFrame(run),
			askForRows: (ids) => send({ t: "rows", ids }),
			rowsMade: (ids) => send({ t: "rowsMade", ids }),
			functions: new MountFunctions({ calls: ofBackground, send }),
			settle: (reply) => ofBackground.settle(reply),
		});
		this.trees.prepare(tree);
		mount.teardowns.defer(() => this.trees.dropNext());
	}

	/**
	 * Draws the first frame into the mount's tree, which its patches then change. The background
	 * hears of it either way: until then it waits.
	 */
	private drawFirstFrame(): void {
		const mount = this.lifetime.currentMount;
		let markup = "";
		this.lifetime.guard(() => {
			const frame = drawFirstFrame(this.component, this.props);
			this.trees.apply(frame.ops);
			this.drawn = mount;
			markup = frame.markup;
		});
		this.lifetime.guard(() => this.send({ t: "drawn", markup }, mount.number));
	}

	/**
	 * The patch in `params`, when it belongs to the current mount and has something to show. A patch
	 * saying the mount failed drops the mount's tree, and the screen keeps what an older mount shows.
	 */
	private patchToShow(params: ToMainThreadParams): Patch | undefined {
		const message = decodeToMainThread(params);
		const mount = this.lifetime.currentMount;
		if (message.mount !== mount.number) return undefined;
		if (this.notStarted === mount) return undefined;
		// Boundary: the background's page is the only sender to the main thread.
		const patch = message as typeof message & Patch;
		if (patch.notStarted === true) {
			this.notStarted = mount;
			this.trees.dropNext();
			if (this.drawn === mount) {
				// Nothing on its first frame would ever answer.
				this.trees.dropShown();
				this.flush({});
			}
			return undefined;
		}
		return patch;
	}

	private send(message: ToBackgroundMessage, mountNumber: number): void {
		this.lynx.getJSContext().dispatchEvent(encodeToBackground(message, mountNumber));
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
			if (this.lifetime.running) {
				this.lifetime.guard(() => this.flush({}));
			}
		});
	}

	private report(error: unknown): void {
		reportTo(this.lynx, error);
	}
}

function setGlobal(globals: object, name: string, value: unknown): void {
	Object.assign(globals, { [name]: value });
}

function reportTo(lynx: PageMainThreadLynx, error: unknown): void {
	lynx.reportError(error instanceof Error ? error : String(error));
}

/**
 * The tree on screen and the one built for the next mount. The next takes the shown one's place in
 * the flush of its first patch, so no empty frame comes between.
 */
class ShownAndNextTrees {
	private shown: ElementTreeMainThread | undefined;
	private next: ElementTreeMainThread | undefined;

	/** Builds `tree` off screen for a new mount. */
	prepare(tree: ElementTreeMainThread): void {
		this.next = tree;
	}

	/** Shows the next tree, if one waits, and applies `ops` to the tree on screen. */
	apply(ops: readonly unknown[]): void {
		if (this.next !== undefined) {
			this.shown?.clear();
			this.shown = this.next;
			this.next = undefined;
		}
		this.shown?.apply(ops);
	}

	dropNext(): void {
		const { next } = this;
		if (next === undefined) return;
		this.next = undefined;
		next.clear();
	}

	dropShown(): void {
		const { shown } = this;
		if (shown === undefined) return;
		this.shown = undefined;
		shown.clear();
	}
}
