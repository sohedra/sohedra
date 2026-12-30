import { describe, expect, it } from "vitest";

import { drawTooltip } from "../../kit/kit-tooltip.js";

const TWO = [{ name: "Bold" }, { name: "Italic" }];

describe("Tooltip.Trigger with focus", () => {
	it("opens the tooltip at once as Tab reaches it, whatever its delay, and closes it as focus goes on", async () => {
		const { tabTo, press, wait, isShown, focused, told } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { delay: 1000 } }],
		});
		await tabTo();
		expect(isShown()).toBe(true);
		expect(focused()).toBe("Bold");
		await press("Tab");
		await wait(20);
		expect(isShown()).toBe(false);
		expect(told()).toEqual(["Bold:true:trigger-focus", "Bold:false:trigger-focus"]);
	});

	it("goes along with Tab from one tooltip to the next, both ways", async () => {
		const { tabTo, press, wait, isShown } = await drawTooltip({ tips: TWO });
		await tabTo();
		await press("Tab");
		await wait(20);
		expect([isShown("Bold"), isShown("Italic")]).toEqual([false, true]);
		await press("Tab", { shift: true });
		await wait(20);
		expect([isShown("Bold"), isShown("Italic")]).toEqual([true, false]);
	});

	it("opens nothing for the focus that a click gives, also one the app keeps to the button", async () => {
		const { click, press, wait, focused, told } = await drawTooltip({
			tips: [
				{ name: "Bold", trigger: { delay: 1000 } },
				{
					name: "Italic",
					trigger: { delay: 1000, onMouseDown: (event) => event.stopPropagation() },
				},
			],
		});
		await click("Bold");
		await wait(20);
		expect(focused()).toBe("Bold");
		await press("Down");
		await click("Italic");
		await wait(20);
		expect(focused()).toBe("Italic");
		expect(told()).toEqual(["Bold", "Italic"]);
	});

	it("opens for focus that the app gives only when the keys were used last", async () => {
		const { click, focus, press, isShown } = await drawTooltip();
		await click("after");
		await focus("Bold");
		expect(isShown()).toBe(false);
		await focus("after");
		await press("Down");
		await focus("Bold");
		expect(isShown()).toBe(true);
	});

	it.each(["Enter", "Space"] as const)(
		"closes it with %s, which presses the button",
		async (key) => {
			const { tabTo, press, wait, isShown, told } = await drawTooltip();
			await tabTo();
			await press(key);
			await wait(50);
			expect(isShown()).toBe(false);
			expect(told()).toEqual(["Bold:true:trigger-focus", "Bold:false:trigger-press", "Bold"]);
		},
	);

	it("keeps it for a key that presses the button with `closeOnClick={false}`", async () => {
		const { tabTo, press, wait, isShown, told } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { closeOnClick: false } }],
		});
		await tabTo();
		await press("Enter");
		await wait(50);
		expect(isShown()).toBe(true);
		expect(told()).toEqual(["Bold:true:trigger-focus", "Bold"]);
	});

	it("closes it on Escape, and opens it again once focus comes back", async () => {
		const { tabTo, press, wait, isShown, focused, told } = await drawTooltip();
		await tabTo();
		await press("Escape");
		await wait(50);
		expect(isShown()).toBe(false);
		expect(focused()).toBe("Bold");
		expect(told()).toEqual(["Bold:true:trigger-focus", "Bold:false:escape-key"]);
		await press("Tab");
		await press("Tab", { shift: true });
		expect(isShown()).toBe(true);
	});

	it("leaves a closed one closed as the terminal loses the focus and gets it back", async () => {
		const { setup, act, tabTo, press, wait, isShown } = await drawTooltip();
		await tabTo();
		await press("Escape");
		// What OpenTUI tells once the terminal does.
		await act(() => setup.renderer.emit("blur"));
		await act(() => setup.renderer.emit("focus"));
		await wait(20);
		expect(isShown()).toBe(false);
	});
});
