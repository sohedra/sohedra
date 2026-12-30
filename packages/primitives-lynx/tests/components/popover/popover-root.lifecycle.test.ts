import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	drawPhone,
	goBack,
	isShown,
	overlayOf,
	tap,
	tapOutside,
	type PopoverPageProps,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const keepsPopup: PopoverPageProps["onOpenChange"] = (open, details) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};
/** The layers over the page, the hidden ones too. */
const layers = () => byId("page").parent!.children.filter(({ tag }) => tag === "overlay");

describe("Popover's popup on the page", () => {
	it("is there only while it is open", async () => {
		await drawPhone();
		expect(layers()).toEqual([]);
		await tap("trigger");
		expect(layers()).toHaveLength(1);
		await tapOutside();
		await later();
		expect(layers()).toEqual([]);
	});

	it("is there before it opens and after it closed with `keepMounted`, hidden", async () => {
		await drawPhone({ keepMounted: true, hasBackdrop: true });
		expect([layers().length, isShown("popup")]).toEqual([1, false]);
		await tap("trigger");
		const popup = byId("popup");
		const [positioner, backdrop] = [byId("positioner"), byId("backdrop")];
		await tap("backdrop");
		await later();
		expect([layers().length, isShown("popup")]).toEqual([1, false]);
		expect([positioner.style("display"), backdrop.style("display")]).toEqual(["none", "none"]);
		await tap("trigger");
		expect(byId("popup")).toBe(popup);
	});

	it("leaves Android's Back to the page while it is kept closed", async () => {
		await drawPhone({ keepMounted: true });
		await tap("trigger");
		const overlay = overlayOf("popup");
		await goBack();
		await later();
		expect(overlay.attribute("visible")).toBe(false);
	});

	it("stays after a close until the app takes it away with unmount()", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		await tapOutside();
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([true, "close outside-press"]);
		api.root.unmount();
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([false, "closed"]);
	});

	it("stays when the app opened it again before it called unmount()", async () => {
		const { api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		await tapOutside();
		await tap("trigger");
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it.each(["open", "on its way out"])(
		"goes at once with a popover that the app takes away while it is %s",
		async (state) => {
			const { log, rerender } = await drawPhone();
			await tap("trigger");
			await later();
			startTransitions();
			if (state !== "open") {
				await tapOutside();
			}
			const count = log.length;
			await rerender({ hasPopover: false });
			await later(6000);
			expect(layers()).toEqual([]);
			expect(log).toHaveLength(count);
		},
	);

	it("tells when it has opened and closed, once its transitions are over", async () => {
		const { log } = await drawPhone();
		startTransitions();
		await tap("trigger");
		await later(1000);
		expect(log).toEqual(["open trigger-press"]);
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect(log).toEqual(["open trigger-press", "opened"]);
		await tapOutside();
		await later(1000);
		expect([isShown("popup"), log.at(-1)]).toEqual([true, "close outside-press"]);
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([false, "closed"]);
	});
});
