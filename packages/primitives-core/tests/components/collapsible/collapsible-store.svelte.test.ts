// CollapsibleStore: a press and its cancel, the presence's idle and ending phases, the panel id.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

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

describe("CollapsibleStore", () => {
	it("toggles on a press after calling onOpenChange, and a cancel keeps it", () => {
		const onOpenChange = vi.fn();
		const { store, props } = setup({ onOpenChange });
		expect(store.toggle(press())).toBe(true);
		expect(store.open).toBe(true);
		expect(onOpenChange).toHaveBeenCalledWith(
			true,
			expect.objectContaining({ reason: "trigger-press" }),
		);
		props.onOpenChange = (_open, details) => details.cancel();
		expect(store.toggle(press())).toBe(false);
		expect(store.open).toBe(true);
	});

	it("is idle when open from the start, and settles a later open on idle a frame after starting", () => {
		const opened = setup({ defaultOpen: true });
		expect(opened.store.state).toEqual({ open: true, disabled: false, transitionStatus: "idle" });

		const { platform, store } = setup();
		store.toggle(press());
		flushSync();
		expect(store.transitionStatus).toBe("starting");
		platform.scheduler.runFrames();
		flushSync();
		expect(store.transitionStatus).toBe("idle");
	});

	it("enters the ending phase a frame after closing, and unmounts on complete", () => {
		const { platform, store } = setup({ defaultOpen: true });
		store.toggle(press());
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.transitionStatus).toBe("idle");
		platform.scheduler.runFrames();
		flushSync();
		expect(store.transitionStatus).toBe("ending");
		store.presence.complete();
		expect(store.mounted).toBe(false);
	});

	it("names the registered panel, the generated id by default, and none once it unmounts", () => {
		const { store } = setup();
		expect(store.panelId).toBe("generated");
		const releaseCustom = store.registerPanel("custom");
		expect(store.panelId).toBe("custom");
		releaseCustom();
		expect(store.panelId).toBe(undefined);
		const release = store.registerPanel(undefined);
		expect(store.panelId).toBe("generated");
		release();
		expect(store.panelId).toBe(undefined);
	});
});
