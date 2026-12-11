// CollapsiblePanelStore: when the panel renders, the size it publishes and waits for on a platform
// that measures at once and one that measures later, its motions, and find-in-page reveals.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { CollapsiblePanelStore } from "../../../src/components/collapsible/collapsible-panel-store.svelte.js";
import { SIZE_WAIT_LIMIT } from "../../../src/components/collapsible/collapsible-rules.js";
import { CollapsibleStore } from "../../../src/components/collapsible/collapsible-store.svelte.js";
import type { CollapsibleStoreProps } from "../../../src/components/collapsible/collapsible-types.js";
import { bound, REASONS, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** The props the root store reads, and the `open` binding, in one writable object. */
type MutableProps = {
	-readonly [
		K in keyof CollapsibleStoreProps<PlatformTypes>
	]: CollapsibleStoreProps<PlatformTypes>[K];
} & { open: boolean | undefined };

const press = () => changeDetails(REASONS.triggerPress);

function setup(initial: Partial<MutableProps> = {}) {
	const platform = createFakePlatform();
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
	effectRoot(() => store.connect());
	flushSync();
	return { platform, props, store };
}

describe("CollapsiblePanelStore", () => {
	function panel(
		initial: Partial<MutableProps> = {},
		options: { keepMounted?: boolean; hiddenUntilFound?: boolean; measuresAtOnce?: boolean } = {},
	) {
		const root = setup(initial);
		const store = new CollapsiblePanelStore(
			() => ({
				keepMounted: options.keepMounted ?? false,
				hiddenUntilFound: options.hiddenUntilFound ?? false,
				id: undefined,
			}),
			{
				root: root.store,
				scheduler: root.platform.scheduler,
				measuresAtOnce: options.measuresAtOnce,
			},
		);
		effectRoot(() => store.connect());
		flushSync();
		/** Runs the frames asked for so far and applies them. */
		const frame = () => {
			root.platform.scheduler.runFrames();
			flushSync();
		};
		/** Moves the clock and applies what the due timeouts did. */
		const advance = (ms: number) => {
			root.platform.scheduler.advance(ms);
			flushSync();
		};
		/** A press on the trigger, applied. */
		const toggle = () => {
			root.store.toggle(press());
			flushSync();
		};
		return { ...root, panel: store, frame, advance, toggle };
	}

	/** A panel that measures later, as Lynx does. */
	const later = (initial: Partial<MutableProps> = {}) => panel(initial, { measuresAtOnce: false });

	const size = { height: 40, width: 100 };
	const other = { height: 60, width: 100 };
	const empty = { height: 0, width: 0 };
	const auto = { height: undefined, width: undefined };

	it("renders while open or animating out, and always when kept mounted", () => {
		const { panel: p, frame, toggle } = panel();
		expect(p.shouldRender).toBe(false);
		toggle();
		expect(p.shouldRender).toBe(true);
		toggle();
		frame();
		p.motionSettled(p.motion);
		expect(p.shouldRender).toBe(false);
		expect(panel({}, { keepMounted: true }).panel.shouldRender).toBe(true);
	});

	it("is hidden only once closed and done animating out", () => {
		const { panel: p, frame, toggle } = panel({}, { keepMounted: true });
		expect(p.hidden).toBe(true);
		toggle();
		expect(p.hidden).toBe(false);
		toggle();
		frame();
		expect(p.hidden).toBe(false);
		p.motionSettled(p.motion);
		expect(p.hidden).toBe(true);
	});

	describe("measuring at once (the default)", () => {
		it("publishes an open's size while it starts, and drops it once its motion settles", () => {
			const { store, panel: p, frame, toggle } = panel();
			toggle();
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(size);
			// Nothing moves in the starting frame.
			expect(p.motion).toBe(null);
			frame();
			expect(store.transitionStatus).toBe("idle");
			const motion = p.motion;
			expect(motion).not.toBe(null);
			p.motionSettled(motion);
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.motion).toBe(null);
			// Settled open: a size is only kept.
			p.sizeMeasured(other);
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.lastSize).toEqual(other);
		});

		it("shows an open without motion as idle at once, keeping its size until its motion settles", () => {
			const { store, panel: p, frame, toggle } = panel();
			toggle();
			p.sizeMeasured(size);
			p.skipMotion();
			expect(store.transitionStatus).toBe("starting");
			expect(p.transitionStatus).toBe("idle");
			expect(p.renderedDimensions).toEqual(size);
			const motion = p.motion;
			expect(motion).not.toBe(null);
			frame();
			expect(p.motion).toBe(motion);
			p.motionSettled(motion);
			expect(p.renderedDimensions).toEqual(auto);
		});

		it("only keeps the size of an initially open panel", () => {
			const { panel: p } = panel({ defaultOpen: true });
			expect(p.preventOpenAnimation).toBe(true);
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.lastSize).toEqual(size);
		});

		it("never publishes a kept size on its own, never waits, and starts no timer", () => {
			const { platform, panel: p, frame, toggle } = panel();
			toggle();
			p.sizeMeasured(size);
			frame();
			p.motionSettled(p.motion);
			toggle();
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.needsSize).toBe(false);
			toggle();
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.needsSize).toBe(false);
			expect(platform.scheduler.pending.timeouts).toBe(0);
		});

		it("finishes a close without motion at once, when requested or when already ending", () => {
			const requested = panel({ defaultOpen: true });
			requested.toggle();
			requested.panel.skipMotion();
			expect(requested.store.mounted).toBe(false);

			const ending = panel({ defaultOpen: true });
			ending.toggle();
			ending.frame();
			expect(ending.store.transitionStatus).toBe("ending");
			ending.panel.skipMotion();
			expect(ending.store.mounted).toBe(false);
		});

		it("animates a close from the size measured as it is requested, kept while it ends", () => {
			const { store, panel: p, frame, toggle } = panel({ defaultOpen: true });
			toggle();
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(size);
			expect(p.motion).toBe(null);
			frame();
			expect(p.transitionStatus).toBe("ending");
			const motion = p.motion;
			expect(motion).toEqual({ status: "ending", size });
			// The ending style owns the size now: a new measurement is only kept.
			p.sizeMeasured(other);
			expect(p.renderedDimensions).toEqual(size);
			expect(p.lastSize).toEqual(other);
			expect(p.motion).toBe(motion);
			expect(store.mounted).toBe(true);
			p.motionSettled(motion);
			expect(store.mounted).toBe(false);
			expect(p.renderedDimensions).toEqual(auto);
		});

		it("publishes a size at ending when none is published yet", () => {
			const { panel: p, frame, toggle } = panel({ defaultOpen: true });
			toggle();
			frame();
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(size);
		});

		it("finishes a close at once when it measures empty at ending", () => {
			const { store, panel: p, frame, toggle } = panel({ defaultOpen: true });
			toggle();
			p.sizeMeasured(size);
			frame();
			p.sizeMeasured(empty);
			expect(store.mounted).toBe(false);
		});

		it("ignores a stale motion, and does not finish closing a panel that reopened", () => {
			const { store, panel: p, frame, toggle } = panel({ defaultOpen: true });
			toggle();
			p.sizeMeasured(size);
			frame();
			const closing = p.motion;
			toggle();
			p.motionSettled(closing);
			expect(store.mounted).toBe(true);
			expect(store.open).toBe(true);
			p.motionSettled(null);
			expect(p.renderedDimensions).toEqual(size);
		});

		it("merges partial sizes", () => {
			const { panel: p, toggle } = panel();
			toggle();
			p.sizeMeasured({ height: 40 });
			p.sizeMeasured({ width: 100 });
			expect(p.lastSize).toEqual(size);
			expect(p.renderedDimensions).toEqual(size);
		});
	});

	describe("measuring later", () => {
		/** A panel opened, measured and settled once, then closed and unmounted: `size` is kept. */
		function measuredOnce() {
			const result = later();
			const { panel: p, frame, toggle } = result;
			toggle();
			p.sizeMeasured(size);
			frame();
			p.motionSettled(p.motion);
			toggle();
			frame();
			p.motionSettled(p.motion);
			expect(result.store.mounted).toBe(false);
			return result;
		}

		it("publishes a kept size in the update that mounts an open", () => {
			const { store, panel: p, frame, toggle } = measuredOnce();
			toggle();
			expect(store.mounted).toBe(true);
			expect(p.renderedDimensions).toEqual(size);
			expect(p.needsSize).toBe(false);
			expect(p.transitionStatus).toBe("starting");
			expect(p.motion).toBe(null);
			frame();
			expect(p.motion).toEqual({ status: "idle", size });
		});

		it("waits for a size on an open with nothing kept, then drops starting with it", () => {
			const { platform, store, panel: p, frame, toggle } = later();
			expect(platform.scheduler.pending.timeouts).toBe(0);
			toggle();
			expect(p.needsSize).toBe(true);
			expect(p.renderedDimensions).toEqual(auto);
			expect(platform.scheduler.pending.timeouts).toBe(1);
			frame();
			expect(store.transitionStatus).toBe("idle");
			expect(p.transitionStatus).toBe("starting");
			expect(p.motion).toBe(null);
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(size);
			expect(p.transitionStatus).toBe("idle");
			expect(p.needsSize).toBe(false);
			expect(p.motion).toEqual({ status: "idle", size });
			flushSync();
			expect(platform.scheduler.pending.timeouts).toBe(0);
		});

		it("does not count an empty kept size for an open", () => {
			const { panel: p, frame, toggle } = later();
			toggle();
			p.sizeMeasured(empty);
			frame();
			p.motionSettled(p.motion);
			toggle();
			frame();
			p.motionSettled(p.motion);
			toggle();
			expect(p.needsSize).toBe(true);
			expect(p.renderedDimensions).toEqual(auto);
		});

		it("goes on at auto when an open's size never comes", () => {
			const { panel: p, frame, advance, toggle } = later();
			toggle();
			frame();
			advance(SIZE_WAIT_LIMIT - 1);
			expect(p.needsSize).toBe(true);
			advance(1);
			expect(p.needsSize).toBe(false);
			expect(p.transitionStatus).toBe("idle");
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.motion).toBe(null);
			// A late size is only kept: the open has settled.
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(auto);
			expect(p.lastSize).toEqual(size);
		});

		it("publishes a kept size with the close request, and shows ending a frame later", () => {
			const { store, panel: p, frame, toggle } = later({ defaultOpen: true });
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(auto);
			toggle();
			expect(p.renderedDimensions).toEqual(size);
			expect(p.needsSize).toBe(false);
			expect(p.transitionStatus).toBe("idle");
			expect(p.motion).toBe(null);
			frame();
			expect(p.transitionStatus).toBe("ending");
			const motion = p.motion;
			expect(motion).toEqual({ status: "ending", size });
			p.motionSettled(motion);
			expect(store.mounted).toBe(false);
		});

		it("finishes a close from an empty kept size as it reaches ending", () => {
			const { store, panel: p, frame, toggle } = later({ defaultOpen: true });
			p.sizeMeasured(empty);
			toggle();
			expect(p.renderedDimensions).toEqual(empty);
			expect(store.mounted).toBe(true);
			frame();
			expect(store.mounted).toBe(false);
		});

		it("holds a close with nothing kept until a size comes, then shows ending a frame after it", () => {
			const { store, panel: p, frame, toggle } = later({ defaultOpen: true });
			toggle();
			expect(p.needsSize).toBe(true);
			frame();
			expect(store.transitionStatus).toBe("ending");
			expect(p.transitionStatus).toBe("idle");
			expect(p.motion).toBe(null);
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(size);
			expect(p.needsSize).toBe(false);
			expect(p.transitionStatus).toBe("idle");
			expect(p.motion).toBe(null);
			flushSync();
			expect(p.transitionStatus).toBe("idle");
			frame();
			expect(p.transitionStatus).toBe("ending");
			expect(p.motion).toEqual({ status: "ending", size });
		});

		it("finishes a close at once when its size never comes", () => {
			const { store, panel: p, frame, advance, toggle } = later({ defaultOpen: true });
			toggle();
			frame();
			advance(SIZE_WAIT_LIMIT);
			expect(store.mounted).toBe(false);
			expect(p.needsSize).toBe(false);
		});

		it("finishes a close at once while the open still waits for its size", () => {
			const { platform, store, panel: p, frame, toggle } = later();
			toggle();
			frame();
			expect(p.transitionStatus).toBe("starting");
			toggle();
			expect(store.mounted).toBe(false);
			expect(p.needsSize).toBe(false);
			expect(p.transitionStatus).toBe(undefined);
			expect(platform.scheduler.pending.timeouts).toBe(0);
		});

		it("replaces a published size with a later one, and only keeps it once settled", () => {
			const { panel: p, frame, toggle } = measuredOnce();
			toggle();
			frame();
			const first = p.motion;
			p.sizeMeasured(other);
			expect(p.renderedDimensions).toEqual(other);
			const second = p.motion;
			expect(second).not.toBe(first);
			// The first motion is stale now.
			p.motionSettled(first);
			expect(p.renderedDimensions).toEqual(other);
			p.motionSettled(second);
			expect(p.renderedDimensions).toEqual(auto);
			p.sizeMeasured(size);
			expect(p.renderedDimensions).toEqual(auto);
		});

		it("keeps the motion when the same size is told again", () => {
			const { panel: p, frame, toggle } = measuredOnce();
			toggle();
			frame();
			const motion = p.motion;
			p.sizeMeasured({ ...size });
			p.sizeMeasured({ height: size.height });
			expect(p.motion).toBe(motion);
			expect(p.lastSize).toEqual(size);
		});

		it("keeps the published size once ending shows, and finishes on an empty one", () => {
			const { store, panel: p, frame, toggle } = later({ defaultOpen: true });
			p.sizeMeasured(size);
			toggle();
			frame();
			p.sizeMeasured(other);
			expect(p.renderedDimensions).toEqual(size);
			p.sizeMeasured(empty);
			expect(store.mounted).toBe(false);
		});

		it("merges partial sizes into the kept size it publishes", () => {
			const { panel: p, toggle } = later({ defaultOpen: true });
			p.sizeMeasured({ height: 40 });
			p.sizeMeasured({ width: 100 });
			toggle();
			expect(p.renderedDimensions).toEqual(size);
		});
	});

	describe("find-in-page", () => {
		it("makes a reveal's open instant, once", () => {
			const { store, panel: p, frame, toggle } = panel({}, { hiddenUntilFound: true });
			expect(p.revealForMatch(press())).toBe(true);
			flushSync();
			expect(store.open).toBe(true);
			expect(p.skipsOpenMotion).toBe(true);
			p.skipMotion();
			expect(p.transitionStatus).toBe("idle");
			expect(p.skipsOpenMotion).toBe(false);
			frame();
			toggle();
			frame();
			p.motionSettled(p.motion);
			toggle();
			expect(p.skipsOpenMotion).toBe(false);
		});

		it("keeps the motion of the next open when a reveal is canceled or never arrives", () => {
			const canceled = panel({ onOpenChange: (_open, details) => details.cancel() });
			expect(canceled.panel.revealForMatch(press())).toBe(false);
			expect(canceled.store.open).toBe(false);
			expect(canceled.panel.skipsOpenMotion).toBe(false);

			const ignored = panel();
			ignored.props.open = false;
			const declined = new CollapsiblePanelStore(
				() => ({ keepMounted: false, hiddenUntilFound: true, id: undefined }),
				{ root: ignored.store, scheduler: ignored.platform.scheduler },
			);
			expect(declined.dropReveal(true)).toBe(true);
			expect(declined.skipsOpenMotion).toBe(false);
		});

		it("does not drop a reveal whose open arrived", () => {
			const { panel: p } = panel();
			p.revealForMatch(press());
			expect(p.dropReveal(true)).toBe(false);
		});
	});
});
