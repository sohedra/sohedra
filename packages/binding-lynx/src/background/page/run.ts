import { flushSync, mount as mountComponent, unmount as unmountComponent } from "svelte";
import type { Component } from "svelte";

import type { BackgroundFunction } from "../../shared/main-thread-function.ts";
import {
	encodeToMainThread,
	replyMessage,
	TO_MAIN_THREAD_METHOD,
} from "../../shared/messages/messages.ts";
import type { CallMessage, Patch } from "../../shared/messages/messages.ts";
import { Op, writeOp } from "../../shared/messages/ops.ts";
import { WaitingCalls } from "../../shared/messages/waiting-calls.ts";
import type { PageProps } from "../../shared/page/mount-page.ts";
import { guard, reportTo } from "../../shared/page/report.ts";
import type { ElementNode, LynxElement } from "../elements/element-node.ts";
import type { ElementTreeBackground } from "../elements/element-tree.ts";
import renderer from "../elements/renderer.ts";
import { refuseElement } from "../elements/tree-node.ts";
import { SentToMainThread } from "../functions/background-function.ts";
import { hydrate } from "../hydration.ts";
import type { BackgroundLynx } from "../lynx/lynx.ts";

export type RunBackgroundLynx = Pick<
	BackgroundLynx,
	"getNativeApp" | "queueMicrotask" | "reportError"
>;

/** What the background's page uses of the background's globals. */
export interface BackgroundGlobals {
	setTimeout(callback: () => void, delay: number): number;
}

/** What `mount` takes besides the component. */
export interface MountOptions {
	/** The element the component goes in, last; the page's root without one. */
	readonly target?: LynxElement;
	/**
	 * The contexts it gets, as `getAllContexts` gives them. Without them it has those of the component
	 * whose effect mounts it, and none from an event handler.
	 */
	// Boundary: as in Svelte's own type, a context's key and value can be anything.
	// oxlint-disable-next-line typescript/no-explicit-any
	readonly context?: Map<any, any>;
}

/**
 * One run of the app on the background: from the page's start or a reload until the next reload or
 * the page's end. It has all that ends with it, and sends the main thread what changed: the ops
 * queued since its last patch, once Svelte's batch that queued them ends.
 */
export class RunBackground {
	readonly number: number;
	readonly calls: WaitingCalls = new WaitingCalls();
	/** The background functions that the main thread may call. */
	readonly functions: SentToMainThread;
	private readonly lynx: RunBackgroundLynx;
	private readonly globals: BackgroundGlobals;
	private readonly tree: ElementTreeBackground;
	/** It waits for the main thread's first frame; once started, what it queues goes out by itself. */
	private state: "new" | "waiting" | "started" | "ended" = "new";
	/** What waits for the first frame's elements, in order. */
	private readonly early: (() => void)[] = [];
	private app: PageProps | undefined;
	/** What `mount` mounted and nothing took away. */
	private readonly mountedBeside = new Set<PageProps>();
	/** What changed since the run last sent. */
	private ops: unknown[] = [];
	/** Whether the next patch shows new data of the page's. */
	private hasNewData = false;

	constructor(
		number: number,
		lynx: RunBackgroundLynx,
		globals: BackgroundGlobals,
		tree: ElementTreeBackground,
	) {
		this.number = number;
		this.lynx = lynx;
		this.globals = globals;
		this.tree = tree;
		this.functions = new SentToMainThread({
			freeFunction: (id) => writeOp(this.next(), Op.FreeFunction, id),
		});
	}

	/**
	 * Mounts the app and sends the first patch, which the page's first run does when the first frame's
	 * message comes. When either throws, the main thread hears `notStarted`.
	 */
	start(component: Component<PageProps>, props: PageProps): void {
		const { tree } = this;
		// The main thread draws no first frame after a reload.
		const waits = this.number === 0;
		if (waits) {
			tree.hydration.waitForFirstFrame();
		} else {
			tree.listenOnRootAgain();
		}
		try {
			// Known before its effects run: one that throws leaves an app to take away.
			this.app = mountComponent(component, { target: tree.root, props, renderer });
			flushSync();
			if (waits) {
				this.state = "waiting";
			} else {
				this.send();
				this.state = "started";
			}
		} catch (error) {
			this.fail(error);
		}
	}

	/** Calls `step` once the background knows the elements on screen: at once, but for a run that waits. */
	whenElementsAreKnown(step: () => void): void {
		if (this.state === "waiting") {
			this.early.push(step);
		} else {
			step();
		}
	}

	/** The first frame is on screen, drawn from `markup`: a run that waits takes it over. */
	hydrate(markup: string): void {
		if (this.state !== "waiting") return;
		try {
			hydrate(this.tree, markup);
			if (this.ops.length > 0 || this.hasNewData) {
				this.send();
			}
			this.state = "started";
			for (const step of this.early.splice(0)) {
				step();
			}
			this.tree.hydration.matchRowsWhenIdle((turn) => {
				this.globals.setTimeout(() => guard(this.lynx, turn), 0);
			});
		} catch (error) {
			this.fail(error);
		}
	}

	mount(
		component: Component<PageProps, PageProps>,
		options: MountOptions & { readonly props?: PageProps },
	): PageProps {
		// Boundary: the elements an app has are the tree's own nodes, by a smaller type.
		const target = (options.target as ElementNode | undefined) ?? this.tree.root;
		const mounted = mountComponent(component, { ...options, target, renderer });
		this.mountedBeside.add(mounted);
		return mounted;
	}

	unmount(mounted: PageProps): void {
		this.mountedBeside.delete(mounted);
		// Svelte gives what a teardown throws as a rejection.
		unmountComponent(mounted).catch((error: unknown) => reportTo(this.lynx, error));
	}

	/** The ops that go out next; nobody reads those of a run that ended. */
	next(): unknown[] {
		if (this.state === "ended") return [];
		if (this.ops.length === 0) {
			this.scheduleSend();
		}
		return this.ops;
	}

	/** The page's data changed: what read it runs again, and the patch says so. */
	dataUpdated(): void {
		if (this.state !== "waiting" && this.state !== "started") return;
		guard(this.lynx, () => flushSync());
		this.hasNewData = true;
		if (this.state === "started") {
			guard(this.lynx, () => this.send());
		}
	}

	/** Calls the main-thread function in `json`, which has `sent` of the background's for as long. */
	async callMainThread(json: string, sent: readonly BackgroundFunction[]): Promise<unknown> {
		const call = this.calls.make();
		this.functions.hold(sent);
		writeOp(this.next(), Op.Run, call.id, json);
		try {
			return await call.answer;
		} finally {
			this.functions.letGo(sent);
		}
	}

	/** Calls the background function a main-thread one gave to `runOnBackground`. */
	async answer({ call, function: id, args }: CallMessage): Promise<void> {
		const answer = await this.functions.call(id, args);
		writeOp(this.next(), Op.Reply, replyMessage(call, answer, refuseElement));
	}

	/**
	 * Takes the app away. What the run queues from now goes nowhere, and its calls are rejected. A run
	 * that failed has ended by the time the page ends it.
	 */
	end(): void {
		if (this.app !== undefined) {
			this.unmount(this.app);
			this.app = undefined;
		}
		this.tree.hydration.stopWaiting();
		for (const mounted of this.mountedBeside) {
			this.unmount(mounted);
		}
		// Also what the teardowns queued: the main thread takes the run's tree off whole.
		this.state = "ended";
		this.ops = [];
		this.calls.abandon();
	}

	private fail(error: unknown): void {
		reportTo(this.lynx, error);
		this.end();
		guard(this.lynx, () => this.sendPatch({ ops: [], notStarted: true }));
	}

	private scheduleSend(): void {
		if (this.state !== "started") return;
		this.lynx.queueMicrotask(() => {
			if (this.state === "started" && this.ops.length > 0) {
				guard(this.lynx, () => this.send());
			}
		});
	}

	/** Sends what is queued. */
	private send(): void {
		const { ops, hasNewData } = this;
		this.ops = [];
		this.hasNewData = false;
		this.sendPatch(hasNewData ? { ops, dataUpdated: true } : { ops });
	}

	private sendPatch(patch: Patch): void {
		const params = encodeToMainThread(patch, this.number);
		this.lynx.getNativeApp().callLepusMethod(TO_MAIN_THREAD_METHOD, params);
	}
}
