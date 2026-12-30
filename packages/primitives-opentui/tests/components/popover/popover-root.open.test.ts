import { describe, expect, it } from "vitest";

import type { PopoverRootChangeEventDetails } from "../../../src/index.js";
import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";

const TWO = [{ name: "Account" }, { name: "Team" }];

describe("Popover.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { app, act, shown, told } = await drawPopover({ open: false });
		await act(() => app.setOpen(true));
		expect(shown()).not.toBeNull();
		await act(() => app.setOpen(false));
		expect(shown()).toBeNull();
		expect(told()).toEqual([]);
	});

	it("is open from the start with `defaultOpen`, against its trigger, whose press closes it", async () => {
		const { click, shown, told, boxOf, saysOpen } = await drawPopover({
			root: { defaultOpen: true },
		});
		expect(shown()).toEqual(["Account", "Rename", "Done"]);
		expect(boxOf("popup")[1]).toBe(boxOf(TRIGGER)[1] + 1);
		expect(saysOpen()).toBe(true);
		await click(TRIGGER);
		expect(shown()).toBeNull();
		expect(told()).toEqual(["false:trigger-press"]);
	});

	it("starts open for the trigger of `defaultTriggerId`, and follows `triggerId`", async () => {
		const first = await drawPopover({
			triggers: TWO,
			root: { defaultOpen: true, defaultTriggerId: "trigger Team" },
		});
		expect(first.shown()![0]).toBe("Team");
		const { props, act, shown, boxOf, saysOpen } = await drawPopover({
			triggers: TWO,
			open: true,
			root: { triggerId: TRIGGER },
		});
		expect(shown()![0]).toBe("Account");
		props.root = { triggerId: "trigger Team" };
		await act();
		expect(shown()![0]).toBe("Team");
		expect(boxOf("popup")[0]).toBe(boxOf("trigger Team")[0]);
		expect([saysOpen(), saysOpen("trigger Team")]).toEqual([false, true]);
	});

	it("stays open when the app cancels the close, whatever asked for it", async () => {
		const { press, click, focus, shown, told } = await drawPopover({
			root: {
				defaultOpen: true,
				onOpenChange: (open, details) => {
					if (!open) {
						details.cancel();
					}
				},
			},
		});
		await press("Escape");
		await click("page", 35);
		await click("close");
		await click(TRIGGER);
		await focus("rename");
		await focus("after");
		expect(shown()).not.toBeNull();
		expect(told()).toEqual([
			"false:escape-key",
			"false:outside-press",
			"false:close-press",
			"false:trigger-press",
			"false:focus-out",
		]);
	});

	it("stays as it is when the app keeps its own `open`", async () => {
		const { click, press, app, act, shown, saysOpen, told } = await drawPopover({
			open: false,
			keepsOpen: true,
		});
		await click(TRIGGER);
		expect(shown()).toBeNull();
		expect(saysOpen()).toBe(false);
		await act(() => app.setOpen(true));
		await press("Escape");
		expect(shown()).not.toBeNull();
		expect(told()).toEqual(["true:trigger-press", "false:escape-key"]);
	});

	it("stays closed when the app cancels the opening, and leaves focus on the trigger", async () => {
		const { focus, press, click, shown, focused } = await drawPopover({
			root: { onOpenChange: (_, details) => details.cancel() },
		});
		await focus(TRIGGER);
		await press("Enter");
		await click(TRIGGER);
		expect(shown()).toBeNull();
		expect(focused()).toBe(TRIGGER);
	});

	it("names its trigger and the event as it opens and closes", async () => {
		const heard: PopoverRootChangeEventDetails[] = [];
		const { click, focus, press, hold } = await drawPopover({
			root: { onOpenChange: (_, details) => void heard.push(details) },
		});
		await click(TRIGGER);
		await click(TRIGGER);
		await focus(TRIGGER);
		await press("Enter");
		await press("Escape");
		await press("Space");
		await click("close");
		await click(TRIGGER);
		await hold("page", { dx: 35 });
		const triggers = heard.map(({ trigger }) => trigger?.renderable?.id);
		expect(triggers).toEqual(heard.map(() => TRIGGER));
		expect(heard.map(({ event }) => event && ("name" in event ? event.name : event.type))).toEqual([
			"up",
			"up",
			"return",
			"escape",
			"space",
			"up",
			"up",
			"down",
		]);
	});

	describe("close()", () => {
		it("closes with a reason of its own, and gives focus back to the trigger", async () => {
			const { app, act, openByMouse, shown, focused, told } = await drawPopover();
			await openByMouse();
			await act(app.close);
			expect(shown()).toBeNull();
			expect(focused()).toBe(TRIGGER);
			expect(told()).toEqual(["false:imperative-action"]);
		});

		it("tells the app nothing while the popover is closed", async () => {
			const { app, act, told } = await drawPopover();
			await act(app.close);
			expect(told()).toEqual([]);
		});
	});
});
