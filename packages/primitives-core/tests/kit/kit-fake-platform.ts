// A platform for core tests: a scheduler the test steps by hand, and services that throw unless
// the test scripts them, so a core decision that asks the platform something unplanned fails.
import {
	FocusMirror,
	type EventService,
	type FocusService,
	type FormService,
	type LocaleService,
	type OrderService,
	type Platform,
	type PlatformTypes,
	type Scheduler,
	type TreeService,
} from "../../src/foundation/kernel/index.js";

/** Any object is an element and any value an event: core never reads either. */
export type FakeTypes = PlatformTypes;

interface Task {
	readonly at: number;
	readonly order: number;
	readonly callback: () => void;
	canceled: boolean;
}

/** A scheduler on a virtual clock, stepped by the test. */
export interface FakeScheduler extends Scheduler {
	/** Moves the clock by `ms`, running due timeouts in order (also ones they schedule). */
	advance(ms: number): void;
	/** Runs the frames requested so far (frames they request wait for the next call). */
	runFrames(): void;
	/** Runs queued microtasks, also ones they queue. */
	runMicrotasks(): void;
	/** How many timeouts, frames and microtasks are pending. */
	readonly pending: {
		readonly timeouts: number;
		readonly frames: number;
		readonly microtasks: number;
	};
}

function createScheduler(): FakeScheduler {
	let time = 0;
	let order = 0;
	let timeouts: Task[] = [];
	let frames: Task[] = [];
	const microtasks: Task[] = [];

	const add = (list: Task[], callback: () => void, at: number) => {
		const task: Task = { at, order: order++, callback, canceled: false };
		list.push(task);
		return () => {
			task.canceled = true;
		};
	};
	const live = (list: Task[]) => list.filter((task) => !task.canceled).length;

	return {
		timeout: (callback, ms) => add(timeouts, callback, time + Math.max(0, ms)),
		frame: (callback) => add(frames, callback, time),
		microtask: (callback) => add(microtasks, callback, time),
		now: () => time,
		advance(ms) {
			const end = time + ms;
			for (;;) {
				const due = timeouts
					.filter((task) => !task.canceled && task.at <= end)
					.sort((a, b) => a.at - b.at || a.order - b.order)[0];
				if (!due) {
					break;
				}
				timeouts = timeouts.filter((task) => task !== due);
				time = due.at;
				due.callback();
			}
			timeouts = timeouts.filter((task) => !task.canceled);
			time = end;
		},
		runFrames() {
			const current = frames;
			frames = [];
			for (const task of current) {
				if (!task.canceled) {
					task.callback();
				}
			}
		},
		runMicrotasks() {
			while (microtasks.length > 0) {
				const task = microtasks.shift()!;
				if (!task.canceled) {
					task.callback();
				}
			}
		},
		get pending() {
			return { timeouts: live(timeouts), frames: live(frames), microtasks: live(microtasks) };
		},
	};
}

/** An element of the fake tree: `parent` links it in, and `tree.contains` walks the links. */
export interface FakeElement {
	readonly name: string;
	readonly parent: FakeElement | null;
}

/** An element named `name` inside `parent`. */
export function fakeElement(name: string, parent: FakeElement | null = null): FakeElement {
	return { name, parent };
}

function containsByParents(ancestor: object | null | undefined, node: object | null | undefined) {
	for (let current = node as FakeElement | null | undefined; current; current = current.parent) {
		if (current === ancestor) {
			return true;
		}
	}
	return false;
}

function unscripted(name: string): never {
	throw new Error(`Unexpected platform call: ${name}. Script it in createFakePlatform().`);
}

/**
 * When the fake platform's focus moves reach its record: at once (the web, whose page listeners
 * run before the element's own), or on the next microtasks (a host that pushes after them).
 * `FOCUS_DELIVERY=late` picks late for a whole run.
 */
export type FocusDelivery = "now" | "late";

export interface FakePlatform extends Platform<FakeTypes> {
	readonly scheduler: FakeScheduler;
	readonly focus: FocusService<FakeTypes> & { readonly record: FocusMirror<FakeTypes> };
	readonly focusDelivery: FocusDelivery;
}

function deliver(platform: FakePlatform, move: () => void): void {
	if (platform.focusDelivery === "now") {
		move();
	} else {
		platform.scheduler.microtask(move);
	}
}

/** Focus moves to `element` (`null`: off everything), as the platform reports it. */
export function moveFocus(
	platform: FakePlatform,
	element: object | null,
	options: { visible?: boolean } = {},
): void {
	deliver(platform, () =>
		platform.focus.record.moved({ element, visible: options.visible ?? true }),
	);
}

/** The app (the window) gains or loses focus, as the platform reports it. */
export function focusApp(platform: FakePlatform, focused: boolean): void {
	deliver(platform, () => platform.focus.record.appFocusChanged(focused));
}

/** Focus leaves its element, and the platform can't say where it went. */
export function leaveFocus(platform: FakePlatform): void {
	deliver(platform, () => platform.focus.record.left());
}

/** A fake platform; services the test doesn't script throw when core calls them. */
export function createFakePlatform(
	script: {
		order?: Partial<OrderService<FakeTypes>>;
		tree?: Partial<TreeService<FakeTypes>>;
		focus?: Partial<FocusService<FakeTypes>>;
		locale?: Partial<LocaleService>;
		form?: Partial<FormService<FakeTypes>>;
		/** The platform's events; unscripted, a change no native event caused carries `undefined`. */
		events?: EventService<FakeTypes>;
		focusDelivery?: FocusDelivery;
		/** The record's wait after a blur that didn't say where focus went (`FocusMirrorDeps`). */
		settleWait?: number;
	} = {},
): FakePlatform {
	const scheduler = createScheduler();
	const tree = { contains: script.tree?.contains ?? containsByParents };
	return {
		scheduler,
		focusDelivery:
			script.focusDelivery ?? (process.env["FOCUS_DELIVERY"] === "late" ? "late" : "now"),
		order: {
			compare: script.order?.compare ?? (() => unscripted("order.compare")),
			// An unscripted platform observes no tree: the order follows the registrations.
			observe: script.order?.observe,
		},
		// Elements made with `fakeElement` form the tree; any other object contains only itself.
		tree,
		focus: {
			focus: script.focus?.focus ?? (() => unscripted("focus.focus")),
			record: new FocusMirror<FakeTypes>({ scheduler, tree, settleWait: script.settleWait }),
		},
		locale: {
			numberFormat: script.locale?.numberFormat ?? (() => unscripted("locale.numberFormat")),
			collator: script.locale?.collator ?? (() => unscripted("locale.collator")),
		},
		form: { requestSubmit: script.form?.requestSubmit ?? (() => unscripted("form.requestSubmit")) },
		events: script.events ?? { none: () => undefined },
	};
}
