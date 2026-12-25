import type { Component } from "svelte";

import { TO_MAIN_THREAD_METHOD } from "../../shared/messages/messages.ts";
import type { ToMainThreadParams } from "../../shared/messages/messages.ts";
import { CLOSED } from "../../shared/page/host.ts";
import type { GlobalProps, InitData, KeyboardState, PageValue } from "../../shared/page/host.ts";
import { reportTo } from "../../shared/page/report.ts";
import { PageMainThread } from "./page.ts";
import type { MainThreadGlobals, PageMainThreadLynx } from "./page.ts";

/** This view's page, while one runs. */
let current: PageMainThread | undefined;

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
	if (current !== undefined) {
		reportTo(lynx, new Error("A page is already mounted in this view."));
		return undefined;
	}
	const started = new PageMainThread(lynx, globals, component, props);
	current = started;

	const engine = lynx.getEngine();
	engine.addEventListener("__RenderPage", ({ data: [data] }) => {
		current?.onRenderPage(data ?? {});
	});
	engine.addEventListener("__UpdatePage", (event) => {
		const options = updatePageOptions(event.data);
		current?.onUpdatePage(options);
	});
	// Without a listener for these two, the engine calls a global of the name instead
	// (`core/renderer/template_assembler.h`), which the page doesn't define.
	// @workaround missing-global-call kind=lynx-gap delete-when="the engine calls no global when nobody listens"
	engine.addEventListener("__UpdateGlobalProps", () => {
		current?.onUpdateGlobalProps();
	});
	engine.addEventListener("__RemoveComponents", () => {});
	// The engine calls it by name when the host asks for the page's data, which the background holds.
	setGlobal(globals, "getPageData", () => null);
	// The engine calls it by name with the host's data, which it keeps when this returns no object.
	setGlobal(globals, "processData", () => null);
	// The engine calls it by name with what a main-thread function was bound with.
	setGlobal(globals, "runWorklet", started.runWorklet);
	lynx.getNative().addEventListener("__DestroyLifetime", () => {
		// Let go first: a new page may start even if the end throws.
		const page = current;
		current = undefined;
		page?.onDestroy();
	});
	setGlobal(globals, TO_MAIN_THREAD_METHOD, (params: ToMainThreadParams) => {
		current?.onMessage(params);
	});
	return started;
}

/** Does nothing: a component that calls it as it is made does so on the background too. */
export function runOnMainThread(): () => Promise<never> {
	return () => new Promise(() => {});
}

/** A first frame has nothing of what `mount` shows: effects and event handlers call it. */
export function mount(): never {
	throw new Error("mount works in effects and event handlers, not as a component is made.");
}

export function unmount(): void {}

/** The host's events and the page's go to the background: a first frame hears none. */
export const host = {
	addEventListener(): void {},
	removeEventListener(): void {},
};
export const page = {
	addEventListener(): void {},
	removeEventListener(): void {},
};

/** Closed in every first frame: the background hears of the keyboard. */
export const keyboard: PageValue<KeyboardState> = { current: CLOSED };

/** The data the first frame is drawn from. */
export const initData: PageValue<InitData> = {
	get current() {
		// Boundary: the app says which keys its host sends; here and below.
		return (current?.initData ?? {}) as InitData;
	},
};

export const globalProps: PageValue<GlobalProps> = {
	get current() {
		return (current?.globalProps ?? {}) as GlobalProps;
	},
};

/** Lynx tells nothing of these before the page is on screen. */
export const innerWidth: PageValue<number | undefined> = { current: undefined };
export const innerHeight: PageValue<number | undefined> = { current: undefined };
export const fontScale: PageValue<number | undefined> = { current: undefined };

/** The options of an `__UpdatePage` event; the host may send none. */
function updatePageOptions([, options]: readonly [data: unknown, options: unknown]): object {
	if (typeof options !== "object" || options === null) return {};
	return options;
}

function setGlobal(globals: object, name: string, value: unknown): void {
	Object.assign(globals, { [name]: value });
}
