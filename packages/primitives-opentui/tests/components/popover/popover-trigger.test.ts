import { describe, expect, it } from "vitest";

import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverWrapped from "./fixtures/popover-wrapped.svelte";

const RIGHT = 2;
const TWO = [{ name: "Account" }, { name: "Team" }];

describe("Popover.Trigger", () => {
	it("opens the popover with a click and closes it with the next", async () => {
		const { click, shown, saysOpen, told } = await drawPopover();
		await click(TRIGGER);
		expect(shown()).not.toBeNull();
		expect(saysOpen()).toBe(true);
		await click(TRIGGER);
		expect(shown()).toBeNull();
		expect(saysOpen()).toBe(false);
		expect(told()).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it.each(["Enter", "Space"] as const)("opens and closes it with %s", async (key) => {
		const { openByKey, focus, press, shown, told } = await drawPopover();
		await openByKey(key);
		expect(shown()).not.toBeNull();
		await focus(TRIGGER);
		await press(key);
		expect(shown()).toBeNull();
		expect(told()).toEqual(["false:trigger-press"]);
	});

	it("held down with Enter presses nothing in the popup that opened", async () => {
		const { focus, act, setup, shown, focused, told } = await drawPopover({ controls: false });
		await focus(TRIGGER);
		// Enter, then twice what a terminal sends while it is held.
		for (const sequence of ["\u001b[13;1:1u", "\u001b[13;1:2u", "\u001b[13;1:2u"]) {
			await act(() => setup.renderer.stdin.emit("data", Buffer.from(sequence)));
		}
		expect(focused()).toBe("close");
		expect(shown()).not.toBeNull();
		expect(told()).toEqual(["true:trigger-press"]);
	});

	it("opens it neither for another button nor for a press released beside it", async () => {
		const { hold, moveTo, letGo, shown } = await drawPopover();
		await hold(TRIGGER, { button: RIGHT });
		await letGo(TRIGGER, { button: RIGHT });
		await hold(TRIGGER);
		await moveTo("page", { dx: 35 });
		await letGo("page", { dx: 35 });
		expect(shown()).toBeNull();
	});

	it("does nothing while it is disabled, and Tab passes it", async () => {
		const { click, focus, press, hover, wait, focused, told } = await drawPopover({
			triggers: [{ name: "Account", props: { disabled: true, openOnHover: true, delay: 0 } }],
		});
		await click(TRIGGER);
		await hover(TRIGGER);
		await wait(50);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(told()).toEqual([]);
	});

	it("takes the open popover over from another, with its payload and its place", async () => {
		const { click, shown, saysOpen, boxOf, press, focused, told } = await drawPopover({
			triggers: TWO,
		});
		await click(TRIGGER);
		await click("trigger Team");
		expect(shown()![0]).toBe("Team");
		expect([saysOpen(), saysOpen("trigger Team")]).toEqual([false, true]);
		expect(boxOf("popup")[0]).toBe(boxOf("trigger Team")[0]);
		expect(told()).toEqual(["true:trigger-press", "true:trigger-press"]);
		await press("Escape");
		expect(focused()).toBe("trigger Team");
	});

	it("shows a payload that changes while the popover is open", async () => {
		const { openByMouse, props, act, shown } = await drawPopover();
		await openByMouse();
		props.triggers = [{ name: "Account", props: { payload: "Ada" } }];
		await act();
		expect(shown()![0]).toBe("Ada");
	});

	it("leaves the popover open where it is as the app takes the trigger away", async () => {
		const { click, openByMouse, press, props, act, setup, shown, boxOf, focused } =
			await drawPopover({ triggers: TWO });
		await openByMouse();
		await press("Escape");
		await click("trigger Team");
		const place = boxOf("popup");
		props.triggers = [{ name: "Account" }];
		await act();
		expect(shown()).not.toBeNull();
		await act(() => setup.resize(44, 20));
		expect(boxOf("popup")).toEqual(place);
		await press("Escape");
		// Its own trigger is gone: the last one that had the focus before a popup gets it.
		expect(focused()).toBe(TRIGGER);
	});

	it("opens nothing when the app prevents its press", async () => {
		const { click, shown } = await drawPopover({
			triggers: [{ name: "Account", props: { onPress: (event) => event.preventSohedraHandler() } }],
		});
		await click(TRIGGER);
		expect(shown()).toBeNull();
	});
});

describe("Popover.Trigger as a control of the app's own", () => {
	it("opens it from a toolbar's button, and the arrows go on from there", async () => {
		const { click, press, linesOf, focused } = await drawScreen(PopoverWrapped, {});
		await click("color");
		expect(linesOf("popup")).toEqual(["Red", "Done"]);
		expect(focused()).toBe("red");
		await press("Right");
		expect(focused()).toBe("red");
		await press("Escape");
		expect(focused()).toBe("color");
		await press("Right");
		expect(focused()).toBe("link");
	});

	it("doesn't open it from a disabled one", async () => {
		const { click, linesOf } = await drawScreen(PopoverWrapped, { disabled: true });
		await click("color");
		expect(linesOf("popup")).toBeNull();
	});

	it("closes it from the app's own button in the popup", async () => {
		const { click, linesOf, focused, log } = await drawScreen(PopoverWrapped, {});
		await click("color");
		await click("done");
		expect(linesOf("popup")).toBeNull();
		expect(focused()).toBe("color");
		expect(log).toEqual(["true:trigger-press", "saved", "false:close-press"]);
	});
});
