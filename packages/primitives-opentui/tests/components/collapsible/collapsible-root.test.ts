import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawCollapsible } from "../../kit/kit-collapsible.js";

describe("Collapsible.Root", () => {
	it("starts open with defaultOpen, and closes on its own", async () => {
		const { click, isOpen, linesOf } = await drawCollapsible({ root: { defaultOpen: true } });
		expect(isOpen()).toBe(true);
		expect(linesOf("trigger")).toEqual(["▼ Details"]);
		await click("trigger");
		expect(isOpen()).toBe(false);
	});

	it("shows what the app says, and only asks it for a change", async () => {
		const { click, isOpen, props, act, told } = await drawCollapsible({
			open: false,
			keepsOpen: true,
		});
		await click("trigger");
		expect(isOpen()).toBe(false);
		expect(told()).toEqual(["true:trigger-press"]);
		props.open = true;
		await act();
		expect(isOpen()).toBe(true);
		await click("trigger");
		expect(isOpen()).toBe(true);
		expect(told()).toEqual(["false:trigger-press"]);
	});

	it("gives the event of a change", async () => {
		const events: (KeyEvent | MouseEvent | undefined)[] = [];
		const { click, focus, press } = await drawCollapsible({
			root: { onOpenChange: (_open, { event }) => void events.push(event) },
		});
		await click("trigger");
		await focus("trigger");
		await press("Space");
		expect(events).toMatchObject([{ type: "up", button: 0 }, { name: "space" }]);
	});

	it.each([true, false])("stays open: %s, when onOpenChange cancels", async (defaultOpen) => {
		const { click, isOpen } = await drawCollapsible({
			root: { defaultOpen, onOpenChange: (_open, details) => details.cancel() },
		});
		await click("trigger");
		expect(isOpen()).toBe(defaultOpen);
	});

	it("ignores the user while it is disabled, whatever the trigger says", async () => {
		const { click, focus, press, focused, linesOf, props, act, isOpen, told } =
			await drawCollapsible({ root: { disabled: true }, trigger: { disabled: false } });
		await click("trigger");
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(told()).toEqual([]);
		expect(linesOf("trigger")).toEqual(["▶ Details"]);
		props.open = true;
		await act();
		expect(isOpen()).toBe(true);
	});
});
