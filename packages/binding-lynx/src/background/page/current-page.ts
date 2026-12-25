import type { Component } from "svelte";

import { isMainThreadFunction } from "../../shared/main-thread-function.ts";
import { TO_BACKGROUND_EVENT } from "../../shared/messages/messages.ts";
import { pageGoneError } from "../../shared/messages/waiting-calls.ts";
import { CLOSED } from "../../shared/page/host.ts";
import type { GlobalProps, InitData, KeyboardState, PageValue } from "../../shared/page/host.ts";
import type { PageProps } from "../../shared/page/mount-page.ts";
import { reportTo } from "../../shared/page/report.ts";
import type { LynxCommonEvents } from "../../types/elements.ts";
import type { LynxEvent } from "../../types/markup.ts";
import type { Handler } from "../elements/element-node.ts";
import renderer from "../elements/renderer.ts";
import type { ListenerOptions } from "../elements/renderer.ts";
import type { WarningsClass } from "../elements/warnings.ts";
import type { LynxApp } from "../lynx/lynx.ts";
import type { Host } from "./host-events.ts";
import { PageBackground } from "./page.ts";
import type { PageBackgroundLynx } from "./page.ts";
import type { BackgroundGlobals, MountOptions } from "./run.ts";

/** This view's page, while one runs. */
let current: PageBackground | undefined;
/** The steps that came before the page, from `listenForPage` until the page starts. */
let early: ((page: PageBackground) => void)[] | undefined;

/** Calls `step` with the page when one runs, and keeps it for the page when none has started yet. */
function forward(step: (page: PageBackground) => void): void {
	if (current === undefined) {
		early?.push(step);
	} else {
		step(current);
	}
}

/**
 * Listens to Lynx for the page `startPage` starts, and keeps what comes before.
 * `background/bootstrap.ts` calls it before the app's code: Lynx drops a message nobody listens for,
 * and an app may start its page later.
 */
export function listenForPage(
	lynx: Pick<PageBackgroundLynx, "getApp" | "getCoreContext" | "getJSModule">,
): void {
	const core = lynx.getCoreContext();
	const app: LynxApp = lynx.getApp();
	early = [];
	core.addEventListener(TO_BACKGROUND_EVENT, (event) => {
		forward((page) => page.onMessage(event));
	});

	app.onAppReload = (data) => {
		forward((page) => page.reload(data));
	};
	app.updateCardData = (data, { type }) => {
		forward((page) => page.updateData(data, type));
	};
	app.updateGlobalProps = (globalProps) => {
		forward((page) => page.updateGlobalProps(globalProps));
	};
	app.publishEvent = (handlerName, data) => {
		forward((page) => page.publishEvent(handlerName, data));
	};
	app.callDestroyLifetimeFun = () => {
		// Let go first: a new page may start even if the end throws.
		const page = current;
		current = undefined;
		page?.destroy();
	};

	const emitter = lynx.getJSModule("GlobalEventEmitter");
	emitter.addListener("onWindowResize", (width: number, height: number) => {
		forward((page) => page.values.resize(width, height));
	});
	emitter.addListener("onFontScaleChanged", ({ scale }: { readonly scale: number }) => {
		forward((page) => {
			page.values.fontScale = scale;
		});
	});
}

/** Starts this view's page on the background. A second start while a page runs is reported. */
export function startPage(
	lynx: PageBackgroundLynx,
	globals: BackgroundGlobals,
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
	OwnWarnings: WarningsClass,
): PageBackground | undefined {
	if (current !== undefined) {
		reportTo(lynx, new Error("A page is already mounted in this view."));
		// A refused start ends the keeping of early steps too.
		early = undefined;
		return undefined;
	}
	const started = new PageBackground(lynx, globals, component, props, OwnWarnings);
	current = started;
	started.start();

	const steps = early ?? [];
	early = undefined;
	for (const step of steps) {
		forward(step);
	}
	return started;
}

/**
 * `runOnMainThread(move)(x)` calls the main-thread function `move` there, once the main thread shows
 * all that changed by now. The promise has what it returns, and rejects when it throws or the page
 * is gone.
 */
export function runOnMainThread<Args extends unknown[], Returned>(
	run: (...args: Args) => Returned,
): (...args: Args) => Promise<Awaited<Returned>> {
	if (!isMainThreadFunction(run)) {
		throw new TypeError(
			'runOnMainThread needs a main-thread function: start its body with "main thread".',
		);
	}
	return (...args) => {
		return new Promise((resolve, reject) => {
			if (current === undefined && early === undefined) {
				reject(pageGoneError());
				return;
			}
			forward((page) => {
				// Boundary: the function's type says what it answers with, which crosses as JSON.
				const settle = resolve as (value: unknown) => void;
				page.runOnMainThread(run, args).then(settle, reject);
			});
		});
	};
}

/**
 * The native app around the page: `on(host, "onWindowResize", (width, height) => …)` in an effect.
 * Outside of one, where `on` takes every target for a DOM element, call `host.addEventListener`.
 */
export const host: Host = {
	[Symbol.toStringTag]: "Host",
	addEventListener: (name, listener) => {
		forward((page) => page.hostEvents.add(name, listener));
	},
	removeEventListener: (name, listener) => {
		forward((page) => page.hostEvents.remove(name, listener));
	},
};

/** What everything on the page is in, as a target for Svelte's `on`. */
export interface Page {
	readonly [Symbol.toStringTag]: "Page";
	addEventListener<Type extends keyof LynxCommonEvents>(
		type: Type,
		handler: (event: LynxCommonEvents[Type]) => unknown,
		options?: ListenerOptions,
	): void;
	/** An event of one kind of element, or of another spelling, as `catchtap`. */
	addEventListener<Event extends LynxEvent>(
		type: string,
		handler: (event: Event) => unknown,
		options?: ListenerOptions,
	): void;
	removeEventListener(
		type: string,
		handler: (event: never) => unknown,
		options?: ListenerOptions,
	): void;
}

/**
 * The page, above all that it drew and `mount` mounted:
 * `on(page, "tap", (event) => …, { capture: true })` in an effect hears every tap, before the
 * handlers of the element tapped. Outside of an effect, call `page.addEventListener`.
 */
export const page: Page = {
	[Symbol.toStringTag]: "Page",
	addEventListener: (type: string, handler: Handler, options?: ListenerOptions) => {
		forward(({ root }) => renderer.addEventListener(root, type, handler, options));
	},
	removeEventListener: (type, handler, options) => {
		// Boundary: `addEventListener` was given it.
		forward(({ root }) => renderer.removeEventListener(root, type, handler as Handler, options));
	},
};

/** The component, and its props with them when it has required ones. */
export type MountArguments<Props extends PageProps, Exports extends PageProps> = {} extends Props
	? [component: Component<Props, Exports>, options?: MountOptions & { readonly props?: Props }]
	: [component: Component<Props, Exports>, options: MountOptions & { readonly props: Props }];

/**
 * Mounts a component elsewhere in the page, such as a dialog, and returns its exports,
 * which `unmount` takes. Call it in an effect or an event handler. What is still mounted goes with
 * the page when it reloads or ends.
 */
export function mount<Props extends PageProps, Exports extends PageProps>(
	...args: MountArguments<Props, Exports>
): Exports;
export function mount(
	component: Component<PageProps, PageProps>,
	options: MountOptions & { readonly props?: PageProps } = {},
): PageProps {
	if (current === undefined) throw new Error("mount needs a page: call it after mountPage.");
	return current.run.mount(component, options);
}

/** Takes away a component `mount` mounted. */
export function unmount(mounted: PageProps): void {
	forward((page) => page.run.unmount(mounted));
}

/** The on-screen keyboard. What reads `keyboard.current` runs again when the keyboard changes. */
export const keyboard: PageValue<KeyboardState> = pageValue(() => {
	return current?.keyboard.current ?? CLOSED;
});

/** The data the native app gives the page, with its updates. Read it in a component. */
export const initData: PageValue<InitData> = pageValue(() => {
	// Boundary: the app says which keys its host sends; here and below.
	return (current?.values.initData ?? {}) as InitData;
});

/** What the native app gives every page, such as a theme. Read it in a component. */
export const globalProps: PageValue<GlobalProps> = pageValue(() => {
	return (current?.values.globalProps ?? {}) as GlobalProps;
});

/** The page's width in `px`, as `100vw`; `undefined` until Lynx tells it, after the first frame. */
export const innerWidth: PageValue<number | undefined> = pageValue(() => {
	return current?.values.innerWidth;
});

/** The page's height in `px`, as `100vh`; `undefined` until Lynx tells it, after the first frame. */
export const innerHeight: PageValue<number | undefined> = pageValue(() => {
	return current?.values.innerHeight;
});

/** How much larger the user has text, 1 being normal; `undefined` until Lynx tells it. */
export const fontScale: PageValue<number | undefined> = pageValue(() => {
	return current?.values.fontScale;
});

function pageValue<Value>(read: () => Value): PageValue<Value> {
	return {
		get current() {
			return read();
		},
	};
}
