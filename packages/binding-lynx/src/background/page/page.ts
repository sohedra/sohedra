import type { Component } from "svelte";

import { readHandlerName } from "../../shared/elements/events.ts";
import type { MainThreadFunction, RefHandle } from "../../shared/main-thread-function.ts";
import { decodeToBackground } from "../../shared/messages/messages.ts";
import type { ToBackgroundMessage } from "../../shared/messages/messages.ts";
import { Op, writeOp } from "../../shared/messages/ops.ts";
import type { HostData } from "../../shared/page/host.ts";
import type { PageProps } from "../../shared/page/mount-page.ts";
import { guard, reportTo } from "../../shared/page/report.ts";
import type { ElementNode } from "../elements/element-node.ts";
import { ElementTreeBackground } from "../elements/element-tree.ts";
import { publishEvent } from "../elements/events.ts";
import type { WarningsClass } from "../elements/warnings.ts";
import { jsonForMainThread } from "../functions/main-thread-function.ts";
import type { BackgroundLynx } from "../lynx/lynx.ts";
import { HostEvents } from "./host-events.ts";
import { HostValues, Keyboard } from "./host-values.svelte.ts";
import { RunBackground } from "./run.ts";
import type { BackgroundGlobals, RunBackgroundLynx } from "./run.ts";

/** What the background's page uses of `lynx`. */
export type PageBackgroundLynx = Pick<
	BackgroundLynx,
	"__globalProps" | "getApp" | "getCoreContext" | "getJSModule"
> &
	RunBackgroundLynx;

/** The background's half of a page: from `startPage` until Lynx destroys the view. */
export class PageBackground {
	private readonly lynx: PageBackgroundLynx;
	private readonly globals: BackgroundGlobals;
	private readonly component: Component<PageProps>;
	private readonly props: PageProps;
	private readonly tree: ElementTreeBackground;
	readonly hostEvents: HostEvents;
	readonly keyboard: Keyboard;
	readonly values: HostValues;
	/** The app's current run: a reload ends it and starts the next. */
	run: RunBackground;

	constructor(
		lynx: PageBackgroundLynx,
		globals: BackgroundGlobals,
		component: Component<PageProps>,
		props: PageProps,
		OwnWarnings: WarningsClass,
	) {
		this.lynx = lynx;
		this.globals = globals;
		this.component = component;
		this.props = props;
		const report = (error: unknown): void => reportTo(lynx, error);
		this.tree = new ElementTreeBackground({
			ops: () => this.run.next(),
			call: () => this.run.calls.make(),
			keep: (id, name, sent) => this.run.functions.keep(id, name, sent),
			forget: (id) => this.run.functions.forget(id),
			observe: (refs) => this.observeRefs(refs),
			warnings:
				OwnWarnings &&
				new OwnWarnings((text) => lynx.reportError(text, { level: "warning" }), report),
			report,
		});
		this.run = new RunBackground(0, lynx, globals, this.tree);
		this.hostEvents = new HostEvents(lynx);
		this.keyboard = new Keyboard((heard) => this.hostEvents.add("keyboardstatuschanged", heard));
		this.values = new HostValues(lynx.getApp().params.updateData, lynx.__globalProps);
	}

	/** The element everything on the page is in. */
	get root(): ElementNode {
		return this.tree.root;
	}

	start(): void {
		this.run.start(this.component, this.props);
	}

	/** The host reloads the page, with data to add. */
	reload(data: HostData): void {
		this.values.addData(data);
		this.run.end();
		this.run = new RunBackground(this.run.number + 1, this.lynx, this.globals, this.tree);
		this.start();
	}

	updateData(data: HostData, type: number): void {
		this.values.updateData(data, type);
		this.run.dataUpdated();
	}

	updateGlobalProps(globalProps: HostData): void {
		// Other libraries read them there.
		this.lynx.__globalProps = globalProps;
		this.values.globalProps = globalProps;
	}

	/** Runs `run` with `args` on the main thread, which then has all that changed by now. */
	async runOnMainThread(run: MainThreadFunction, args: readonly unknown[]): Promise<unknown> {
		const { json, sent, refs } = jsonForMainThread({ run, args });
		this.observeRefs(refs);
		return this.run.callMainThread(json, sent);
	}

	publishEvent(handlerName: string, data: unknown): void {
		const name = readHandlerName(handlerName);
		// An ended run's screen stays until the next run shows.
		if (name.run !== this.run.number) return;
		// Lynx may send an event of the first frame before that frame's markup.
		this.run.whenElementsAreKnown(() => publishEvent(this.tree, name, data, this.lynx));
	}

	onMessage(event: { readonly data: unknown }): void {
		guard(this.lynx, () => {
			const { run } = this;
			const received = decodeToBackground(event);
			if (received.run !== run.number) return;
			// Boundary: the main thread's page is the only sender to the background.
			const message = received as typeof received & ToBackgroundMessage;
			switch (message.t) {
				case "reply":
					run.calls.settle(message);
					return;
				case "drawn":
					run.hydrate(message.markup);
					return;
				case "rows":
					this.tree.writeRows(message.ids);
					return;
				case "rowsMade":
					this.tree.hydration.matchRows(message.ids);
					return;
				case "uids":
					this.tree.toldUids(message);
					return;
				case "call":
					void run.answer(message);
					return;
				case "freed":
					run.functions.freed(message.ids);
					return;
			}
		});
	}

	destroy(): void {
		this.run.end();
		this.hostEvents.end();
	}

	/**
	 * Has the main thread told when nothing on the background has one of `refs` anymore. The app's
	 * modules keep a ref over reloads, so that is told by the run there is then.
	 */
	private observeRefs(refs: readonly RefHandle[]): void {
		for (const ref of refs) {
			// The callback has only the id: with the ref in it, the ref would never be gone.
			const { id } = ref;
			ref.observer ??= this.lynx.getNativeApp().createJSObjectDestructionObserver(() => {
				writeOp(this.run.next(), Op.FreeRef, id);
			});
		}
	}
}
