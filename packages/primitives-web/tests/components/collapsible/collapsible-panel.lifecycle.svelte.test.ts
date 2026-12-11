// Collapsible.Panel's lifecycle decisions on the web: the step each phase of an open or a close
// takes for how the panel animates (`panelStep`), the size it renders, and those steps driving the
// core panel store on a scheduler the test steps by hand.

import {
	CollapsiblePanelStore,
	CollapsibleStore,
	type CollapsibleStoreProps,
	type PanelDimensions,
} from "@sohedra/primitives-core/collapsible";
import { bound, REASONS, type Scheduler } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import {
	NO_STEP,
	panelStep,
	persistsHiddenTransitionStyles,
	renderedSize,
} from "#lib/components/collapsible/collapsible-panel-rules.js";
import type {
	PanelAnimationType,
	PanelPhase,
} from "#lib/components/collapsible/collapsible-types.js";
import {
	createChangeEventDetails,
	webPlatform,
	type WebTypes,
} from "#lib/foundation/kernel/index.js";

/** A scheduler on a virtual clock that the test steps by hand. */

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

function createFakeScheduler(): FakeScheduler {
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

const opening: PanelPhase = {
	open: true,
	mounted: true,
	transitionStatus: "starting",
	preventOpenAnimation: false,
	skipsOpenMotion: false,
};
const closing: PanelPhase = { ...opening, open: false, transitionStatus: "idle" };
const ending: PanelPhase = { ...closing, transitionStatus: "ending" };

const size = { height: 40, width: 100 };
const auto = { height: undefined, width: undefined };

describe("panelStep", () => {
	it("measures an open without motion plainly, and skips its motion", () => {
		expect(panelStep(opening, "none")).toEqual({
			kind: "measure-open",
			resetLayout: false,
			suppressAnimationName: false,
			zeroDuration: null,
			skipMotion: true,
		});
	});

	it("measures a transition open with the layout reset, a keyframe open without its keyframes", () => {
		expect(panelStep(opening, "css-transition")).toEqual({
			kind: "measure-open",
			resetLayout: true,
			suppressAnimationName: false,
			zeroDuration: null,
			skipMotion: false,
		});
		expect(panelStep(opening, "css-animation")).toEqual({
			kind: "measure-open",
			resetLayout: false,
			suppressAnimationName: true,
			zeroDuration: null,
			skipMotion: false,
		});
	});

	it("makes a find-in-page reveal's open instant", () => {
		const revealed = { ...opening, skipsOpenMotion: true };
		expect(panelStep(revealed, "css-transition")).toMatchObject({
			zeroDuration: "transition-duration",
			skipMotion: true,
		});
		expect(panelStep(revealed, "css-animation")).toMatchObject({
			zeroDuration: "animation-duration",
			skipMotion: true,
		});
	});

	it("keeps the size an initially open keyframe panel closes from", () => {
		const initiallyOpen = {
			...opening,
			transitionStatus: "idle",
			preventOpenAnimation: true,
		} as const;
		expect(panelStep(initiallyOpen, "css-animation")).toEqual({ kind: "remember-size" });
		expect(panelStep(initiallyOpen, "css-transition")).toBe(NO_STEP);
		expect(panelStep({ ...initiallyOpen, preventOpenAnimation: false }, "css-animation")).toBe(
			NO_STEP,
		);
	});

	it("measures a close with motion as it is requested, and finishes one without at once", () => {
		expect(panelStep(closing, "css-transition")).toEqual({ kind: "measure-close" });
		expect(panelStep({ ...closing, transitionStatus: "starting" }, "css-animation")).toEqual({
			kind: "measure-close",
		});
		expect(panelStep(closing, "none")).toEqual({ kind: "skip-motion" });
	});

	it("measures again as it ends, restarting keyframes, and finishes an ending without motion", () => {
		expect(panelStep(ending, "css-animation")).toEqual({
			kind: "measure-ending",
			restartAnimation: true,
		});
		expect(panelStep(ending, "css-transition")).toEqual({
			kind: "measure-ending",
			restartAnimation: false,
		});
		expect(panelStep(ending, "none")).toEqual({ kind: "skip-motion" });
	});

	it("needs nothing while settled open or closed", () => {
		expect(panelStep({ ...opening, transitionStatus: "idle" }, "css-transition")).toBe(NO_STEP);
		expect(
			panelStep({ ...closing, mounted: false, transitionStatus: undefined }, "css-transition"),
		).toBe(NO_STEP);
	});
});

describe("renderedSize", () => {
	it("runs a keyframe close from the last size while nothing is published", () => {
		expect(renderedSize(true, "css-animation", auto, size)).toBe(size);
	});

	it("shows the published size otherwise", () => {
		const published = { height: 10, width: 20 };
		expect(renderedSize(true, "css-animation", published, size)).toBe(published);
		expect(renderedSize(true, "css-transition", auto, size)).toBe(auto);
		expect(renderedSize(false, "css-animation", auto, size)).toBe(auto);
	});
});

describe("persistsHiddenTransitionStyles", () => {
	it("keeps the collapsed styles of a closed hiddenUntilFound panel that does not use keyframes", () => {
		expect(persistsHiddenTransitionStyles(true, true, "css-transition")).toBe(true);
		expect(persistsHiddenTransitionStyles(true, true, null)).toBe(true);
		expect(persistsHiddenTransitionStyles(true, true, "css-animation")).toBe(false);
		expect(persistsHiddenTransitionStyles(true, false, "css-transition")).toBe(false);
		expect(persistsHiddenTransitionStyles(false, true, "css-transition")).toBe(false);
	});
});

/** The props the root store reads, and the `open` binding, in one writable object. */
type MutableProps = {
	-readonly [K in keyof CollapsibleStoreProps<WebTypes>]: CollapsibleStoreProps<WebTypes>[K];
} & { open: boolean | undefined };

const roots: (() => void)[] = [];

afterEach(() => {
	roots.splice(0).forEach((cleanup) => cleanup());
});

const press = () => createChangeEventDetails(REASONS.triggerPress, new MouseEvent("click"));

function setup(initial: Partial<MutableProps> = {}) {
	const platform = { ...webPlatform, scheduler: createFakeScheduler() };
	const props = $state<MutableProps>({
		open: undefined,
		defaultOpen: undefined,
		onOpenChange: undefined,
		disabled: undefined,
		...initial,
	});
	const store = new CollapsibleStore(() => props, {
		open: bound(
			() => props.open,
			(next) => (props.open = next),
		),
		defaultPanelId: "generated",
		scheduler: platform.scheduler,
	});
	roots.push($effect.root(() => store.connect()));
	flushSync();
	return { platform, props, store };
}

/** The old panel store's calls, on the new store and `panelStep` (see the header). */
function withSteps(panel: CollapsiblePanelStore<WebTypes>, root: CollapsibleStore<WebTypes>) {
	return Object.assign(panel, {
		step(animationType: PanelAnimationType) {
			const step = panelStep(
				{
					open: root.open,
					mounted: root.mounted,
					transitionStatus: root.transitionStatus,
					preventOpenAnimation: panel.preventOpenAnimation,
					skipsOpenMotion: panel.skipsOpenMotion,
				},
				animationType,
			);
			if (step.kind === "skip-motion") {
				panel.skipMotion();
				return { kind: "none" };
			}
			if (step.kind === "measure-open") {
				const { skipMotion, ...oldStep } = step;
				if (skipMotion) {
					panel.skipMotion();
				}
				return oldStep;
			}
			return step;
		},
		openMeasured: (size: PanelDimensions) => panel.sizeMeasured(size),
		closeMeasured: (size: PanelDimensions) => panel.sizeMeasured(size),
		endingMeasured(size: PanelDimensions) {
			panel.sizeMeasured(size);
			return root.mounted;
		},
		finishClose: () => panel.motionSettled(panel.motion),
	});
}

describe("Collapsible.Panel driving the panel store", () => {
	function panel(initial: Partial<MutableProps> = {}, keepMounted = false) {
		const root = setup(initial);
		const store = new CollapsiblePanelStore(
			() => ({ keepMounted, hiddenUntilFound: false, id: undefined }),
			{ root: root.store, scheduler: root.platform.scheduler },
		);
		roots.push($effect.root(() => store.connect()));
		flushSync();
		/** Runs the frames the root's presence asked for and applies them. */
		const frame = () => {
			root.platform.scheduler.runFrames();
			flushSync();
		};
		return { ...root, panel: withSteps(store, root.store), frame };
	}

	const size = { height: 40, width: 100 };
	const empty = { height: 0, width: 0 };

	describe("step", () => {
		it("opens without motion at once: measures, and shows idle while the root starts", () => {
			const { store, panel: p } = panel();
			store.toggle(press());
			flushSync();
			expect(p.step("none")).toEqual({
				kind: "measure-open",
				resetLayout: false,
				suppressAnimationName: false,
				zeroDuration: null,
			});
			expect(store.transitionStatus).toBe("starting");
			expect(p.transitionStatus).toBe("idle");
		});

		it("finishes a close without motion at once", () => {
			const { store, panel: p } = panel({ defaultOpen: true });
			store.toggle(press());
			flushSync();
			expect(p.step("none")).toEqual({ kind: "none" });
			expect(store.mounted).toBe(false);
		});

		it("measures a close with motion, then animates the ending from that size", () => {
			const { store, panel: p, frame } = panel({ defaultOpen: true });
			store.toggle(press());
			flushSync();
			expect(p.step("css-transition")).toEqual({ kind: "measure-close" });
			p.closeMeasured(size);
			frame();
			expect(store.transitionStatus).toBe("ending");
			expect(p.step("css-animation")).toEqual({ kind: "measure-ending", restartAnimation: true });
			expect(p.endingMeasured(size)).toBe(true);
			expect(p.renderedDimensions).toEqual(size);
			expect(store.mounted).toBe(true);
		});

		it("unmounts at once when ending without motion or without a size", () => {
			const noMotion = panel({ defaultOpen: true });
			noMotion.store.toggle(press());
			flushSync();
			noMotion.frame();
			expect(noMotion.panel.step("none")).toEqual({ kind: "none" });
			expect(noMotion.store.mounted).toBe(false);

			const noSize = panel({ defaultOpen: true });
			noSize.store.toggle(press());
			flushSync();
			noSize.frame();
			expect(noSize.panel.step("css-transition")).toMatchObject({ kind: "measure-ending" });
			expect(noSize.panel.endingMeasured(empty)).toBe(false);
			expect(noSize.store.mounted).toBe(false);
		});
	});

	it("does not finish closing a panel that reopened", () => {
		const { store, panel: p } = panel({ defaultOpen: true });
		p.finishClose();
		expect(store.mounted).toBe(true);
	});
});
