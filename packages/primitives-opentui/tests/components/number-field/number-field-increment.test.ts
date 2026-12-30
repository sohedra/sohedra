import { MouseButtons } from "@opentui/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type AppProps, drawNumberField } from "../../kit/kit-number-field.js";

/** How long a button is held before it repeats, and how long between two steps then. */
const DELAY = 400;
const EACH = 60;

/** The field, with a clock that only moves when it is told to. */
async function drawHeld(props: AppProps) {
	const field = await drawNumberField(props);
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
	return { ...field, wait: (ms: number) => field.act(() => void vi.advanceTimersByTime(ms)) };
}

afterEach(() => void vi.useRealTimers());

describe("NumberField.Increment and NumberField.Decrement", () => {
	it("step once with a click, commit, and give focus to the text field", async () => {
		const { click, focused, told, text } = await drawNumberField({ defaultValue: 5 });
		await click("more");
		expect(told()).toEqual(["6:increment-press", "commit 6:increment-press"]);
		expect(focused()).toBe("input");
		await click("less");
		await click("less");
		expect(told().slice(-2)).toEqual(["4:decrement-press", "commit 4:decrement-press"]);
		expect(text()).toBe("4");
	});

	it("step by `largeStep` with Shift and by `smallStep` with Alt", async () => {
		const { clickWith, value } = await drawNumberField({ defaultValue: 5, smallStep: 0.5 });
		await clickWith("more", { shift: true });
		expect(value()).toBe("15");
		await clickWith("less", { alt: true });
		expect(value()).toBe("14.5");
	});

	it("go to the grid from `min` with `snapOnStep`, each in its direction", async () => {
		const root = { defaultValue: 6, min: 1, step: 4, snapOnStep: true };
		const up = await drawNumberField(root);
		await up.click("more");
		expect(up.value()).toBe("9");
		const down = await drawNumberField(root);
		await down.click("less");
		expect(down.value()).toBe("5");
	});

	it("step from the text being typed", async () => {
		const { enter, click, text } = await drawNumberField({ defaultValue: 5 });
		await enter("1200");
		await click("more");
		expect(text()).toBe("1,201");
	});

	it("do nothing at the bound they step to, and say so", async () => {
		const { click, told, locked, stepBy, value } = await drawNumberField({
			defaultValue: 8,
			min: 8,
			max: 10,
		});
		expect(locked()).toEqual([true, false]);
		await click("less");
		expect(told()).toEqual([]);
		await stepBy("more", 4);
		expect(value()).toBe("10");
		expect(locked()).toEqual([false, true]);
	});

	describe("while the button is held", () => {
		it("step at once, then after a moment again and again, and commit once let go", async () => {
			const { hold, wait, letGo, told, value } = await drawHeld({ defaultValue: 0 });
			await hold("more");
			expect(value()).toBe("1");
			await wait(DELAY - 1);
			expect(value()).toBe("1");
			await wait(1 + EACH);
			expect(value()).toBe("2");
			await wait(EACH * 3);
			expect(told().at(-1)).toBe("5:increment-press");
			await letGo("more");
			expect(told()).toEqual(["commit 5:increment-press"]);
			await wait(DELAY * 2);
			expect(value()).toBe("5");
		});

		it("wait while the mouse is off the button, and go on once it is back", async () => {
			const { hold, moveTo, wait, letGo, told, value } = await drawHeld({ defaultValue: 0 });
			await hold("more");
			await moveTo("submit");
			await wait(DELAY * 2);
			expect(value()).toBe("1");
			await moveTo("more");
			expect(value()).toBe("2");
			await wait(DELAY + EACH);
			expect(value()).toBe("3");
			await moveTo("submit");
			told();
			await letGo("submit");
			expect(told()).toEqual(["commit 3:increment-press"]);
			await moveTo("more");
			await wait(DELAY * 2);
			expect(value()).toBe("3");
		});

		it("stop at the bound, and still commit once let go", async () => {
			const { hold, wait, letGo, told, value } = await drawHeld({ defaultValue: 0, max: 3 });
			await hold("more");
			await wait(DELAY + EACH * 10);
			expect(value()).toBe("3");
			told();
			await letGo("more");
			expect(told()).toEqual(["commit 3:increment-press"]);
		});

		it.each([
			{ name: "is disabled", change: { disabled: true } },
			{ name: "is read-only", change: { readOnly: true } },
			{ name: "is gone", change: { mounted: false } },
			{ name: "has lost its button", change: { hasMore: false } },
		])("stop once the field $name", async ({ change }) => {
			const { props, act, hold, wait, value } = await drawHeld({ defaultValue: 0 });
			await hold("more");
			Object.assign(props, change);
			await act();
			await wait(DELAY + EACH * 5);
			expect(value()).toBe("1");
		});
	});

	it.each([
		{ name: "the field is disabled", props: { disabled: true }, locked: [true, true] },
		{ name: "the field is read-only", props: { readOnly: true }, locked: [false, false] },
		{
			name: "they are disabled",
			props: { more: { disabled: true }, less: { disabled: true } },
			locked: [true, true],
		},
	])("do nothing while $name", async ({ props, locked: expected }) => {
		const { stepBy, told, locked } = await drawNumberField({ defaultValue: 5, ...props });
		expect(locked()).toEqual(expected);
		await stepBy("more");
		await stepBy("less");
		expect(told()).toEqual([]);
	});

	it("do nothing for another mouse button", async () => {
		const { click, hold, letGo, told } = await drawNumberField({ defaultValue: 5 });
		await click("more");
		told();
		await hold("more", { button: MouseButtons.RIGHT });
		await letGo("more", { button: MouseButtons.RIGHT });
		expect(told()).toEqual([]);
	});

	it("are no stops for Tab", async () => {
		const { focus, press, focused } = await drawNumberField({ defaultValue: 5 });
		await focus("input");
		await press("Tab");
		expect(focused()).toBe("note");
	});

	it("tell the app of a press, which can keep the step from happening as the button goes down", async () => {
		const heard: string[] = [];
		const { click, told } = await drawNumberField({
			defaultValue: 5,
			more: { onPress: () => void heard.push("press") },
			less: { onMouseDown: (event) => event.preventDefault() },
		});
		await click("more");
		expect(heard).toEqual(["press"]);
		told();
		await click("less");
		expect(told()).toEqual([]);
	});
});
