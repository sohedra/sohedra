// The open pipeline on its own: the order of its steps, a dropped close, the trigger a close
// reports, a kind's hook that refuses, `preventUnmountOnClose()` after the commit, and an unmount
// asked for while a change runs.
import { describe, expect, it, vi } from "vitest";

import {
	bound,
	Controllable,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import type { OpenChangeSource } from "../../../src/foundation/popup-base/index.js";
import { PopupOpenPipeline } from "../../../src/foundation/popup/popup-open-pipeline.js";
import { PopupOpenRecord } from "../../../src/foundation/popup/popup-open-record.svelte.js";
import type {
	PopupChangeEventDetails,
	PopupHooks,
} from "../../../src/foundation/popup/popup-types.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element } from "../../kit/kit-stand-ins.js";

type Details = PopupChangeEventDetails<PlatformTypes>;

const details = (reason: string, trigger?: Element) =>
	changeDetails(reason, "click", trigger) as Details;

/** A pipeline over a local open value, its steps recorded in `steps`. */
function setup(
	options: {
		open?: boolean;
		hooks?: PopupHooks<Details, OpenChangeSource>;
		onOpenChange?: (open: boolean, details: Details) => void;
		closeTrigger?: Element;
	} = {},
) {
	const steps: string[] = [];
	const value = $state<{ current: boolean | undefined }>({ current: undefined });
	const open = new Controllable<boolean>({
		source: bound(
			() => value.current,
			(next) => (value.current = next),
		),
		default: () => options.open ?? false,
		name: "Test",
		state: "open",
	});
	const record = new PopupOpenRecord<PlatformTypes>({
		heardOpen: open.current,
		openMethod: undefined,
		instantType: undefined,
	});
	const onOpenChange = vi.fn((next: boolean, eventDetails: Details) => {
		steps.push("onOpenChange");
		options.onOpenChange?.(next, eventDetails);
	});
	const unmount = vi.fn();
	const pipeline = new PopupOpenPipeline<Details, OpenChangeSource>(() => ({ onOpenChange }), {
		open,
		record,
		hooks: options.hooks ?? {},
		dropped: () => steps.push("dropped"),
		closeTrigger: () => options.closeTrigger,
		announce: () => steps.push("announce"),
		commit: () => steps.push(`commit ${open.current}`),
		unmount,
	});
	return { pipeline, open, record, steps, onOpenChange, unmount };
}

describe("PopupOpenPipeline", () => {
	describe("setOpen", () => {
		it("calls onOpenChange, announces, writes and commits, in that order", () => {
			const { pipeline, steps } = setup();

			expect(pipeline.setOpen(true, details(REASONS.triggerPress), {})).toBe(true);

			expect(steps).toEqual(["onOpenChange", "announce", "commit true"]);
		});

		it("stops a canceled change before the announcement and the commit", () => {
			const { pipeline, open, steps } = setup({
				onOpenChange: (_next, eventDetails) => eventDetails.cancel(),
			});

			expect(pipeline.setOpen(true, details(REASONS.triggerPress), {})).toBe(false);

			expect(steps).toEqual(["onOpenChange"]);
			expect(open.current).toBe(false);
		});

		it("drops a close while closed before the kind's hook and onOpenChange", () => {
			const close = vi.fn();
			const { pipeline, steps } = setup({ hooks: { close } });

			expect(pipeline.setOpen(false, details(REASONS.escapeKey), {})).toBe(false);

			expect(steps).toEqual(["dropped"]);
			expect(close).not.toHaveBeenCalled();
		});

		it("stops at a kind's hook that refuses the change", () => {
			const { pipeline, steps } = setup({ open: true, hooks: { close: () => false } });

			expect(pipeline.setOpen(false, details(REASONS.escapeKey), {})).toBe(false);

			expect(steps).toEqual([]);
		});

		it("names the close trigger in a close that names none, and only there", () => {
			const active = element("active");
			const named = element("named");
			const { pipeline, onOpenChange } = setup({ open: true, closeTrigger: active });

			pipeline.setOpen(false, details(REASONS.escapeKey), {});
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ trigger: active }),
			);

			pipeline.setOpen(true, details(REASONS.triggerPress), {});
			expect(onOpenChange.mock.lastCall?.[1].trigger).toBeUndefined();

			pipeline.setOpen(false, details(REASONS.triggerPress, named), {});
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ trigger: named }),
			);
		});

		it("calls the kind's after-hook once the change is committed", () => {
			const { pipeline, steps } = setup({
				hooks: { opened: () => steps.push("opened") },
			});

			pipeline.setOpen(true, details(REASONS.triggerPress), {});

			expect(steps.at(-1)).toBe("opened");
		});
	});

	describe("preventUnmountOnClose()", () => {
		it("keeps the popup mounted when called during onOpenChange", () => {
			const { pipeline, record } = setup({
				open: true,
				onOpenChange: (_next, eventDetails) => eventDetails.preventUnmountOnClose(),
			});

			pipeline.setOpen(false, details(REASONS.escapeKey), {});

			expect(record.preventsUnmount).toBe(true);
		});

		it("applies when called once the close is committed, until the popup opens again", () => {
			const closes: Details[] = [];
			const { pipeline, record } = setup({
				open: true,
				onOpenChange: (next, eventDetails) => {
					if (!next) {
						closes.push(eventDetails);
					}
				},
			});
			pipeline.setOpen(false, details(REASONS.escapeKey), {});
			expect(record.preventsUnmount).toBe(false);

			closes[0].preventUnmountOnClose();
			expect(record.preventsUnmount).toBe(true);

			pipeline.setOpen(true, details(REASONS.triggerPress), {});
			closes[0].preventUnmountOnClose();
			expect(record.preventsUnmount).toBe(false);
		});
	});

	describe("an unmount asked for during a change", () => {
		it("waits for the change's end", () => {
			const { pipeline, unmount } = setup({
				open: true,
				onOpenChange: () => {
					expect(pipeline.waitsToUnmount()).toBe(true);
					expect(unmount).not.toHaveBeenCalled();
				},
			});

			pipeline.setOpen(false, details(REASONS.escapeKey), {});

			expect(unmount).toHaveBeenCalledTimes(1);
		});

		it("runs at once outside a change", () => {
			const { pipeline, unmount } = setup();

			expect(pipeline.waitsToUnmount()).toBe(false);

			expect(unmount).not.toHaveBeenCalled();
		});
	});
});
