import { describe, expect, it } from "vitest";

import { drawNumberField } from "../../kit/kit-number-field.js";

describe("NumberField.Root", () => {
	it("starts from `defaultValue`, which the app's empty `value` takes too", async () => {
		const { text, value } = await drawNumberField({ defaultValue: 1234 });
		expect([text(), value()]).toEqual(["1,234", "1234"]);
		const empty = await drawNumberField();
		expect([empty.text(), empty.value()]).toEqual(["", "undefined"]);
	});

	it("shows the values the app sets, and is empty for null and undefined", async () => {
		const { props, act, text, click, told } = await drawNumberField({ value: 5 });
		await click("more");
		props.value = 40;
		await act();
		expect(text()).toBe("40");
		props.value = null;
		await act();
		expect(text()).toBe("");
		props.value = 7;
		await act();
		props.value = undefined;
		await act();
		expect(text()).toBe("");
		expect(told()).toEqual(["6:increment-press", "commit 6:increment-press"]);
	});

	it("keeps the text being typed over a value the app sets, until it is left", async () => {
		const { props, act, enter, leave, text } = await drawNumberField({ value: 5, inField: false });
		await enter("12.");
		props.value = 40;
		await act();
		expect(text()).toBe("12.");
		await leave();
		expect(text()).toBe("12");
	});

	describe("of an app that cancels a change", () => {
		it("keeps the value, whatever the user does, and commits nothing", async () => {
			const { props, click, focus, press, wheel, hold, moveTo, text, told } = await drawNumberField(
				{ defaultValue: 5, allowWheelScrub: true },
			);
			props.onValueChange = (_, details) => details.cancel();
			await focus("input");
			await press("Up");
			await wheel("input", "up");
			await click("more");
			await hold("area");
			await moveTo("area", { dx: 1 });
			expect(text()).toBe("5");
			expect(told()).toEqual([
				"6:keyboard",
				"6:wheel",
				"6:increment-press",
				"commit 5:increment-press",
				"6:scrub",
			]);
		});

		it("shows the typed text until it is left, and then the value", async () => {
			const { enter, leave, text, value, told } = await drawNumberField({
				defaultValue: 5,
				onValueChange: (_, details) => details.cancel(),
			});
			await enter("62");
			expect([text(), value()]).toEqual(["62", "5"]);
			await leave();
			expect([text(), value()]).toEqual(["5", "5"]);
			expect(told().filter((entry) => entry.startsWith("commit"))).toEqual([]);
		});
	});

	it("shows the app's value again where the app doesn't take a step", async () => {
		const { focus, press, click, text } = await drawNumberField({
			value: 5,
			accepts: (next) => next! <= 6,
		});
		await focus("input");
		await press("Up");
		expect(text()).toBe("6");
		await press("Up");
		expect(text()).toBe("6");
		await click("more");
		expect(text()).toBe("6");
	});

	it("steps from the typed text, which the app didn't take", async () => {
		const { enter, press, click, told } = await drawNumberField({ value: 5, accepts: () => false });
		await enter("41");
		told();
		await press("Up");
		expect(told()).toEqual(["42:keyboard", "commit 42:keyboard"]);
		await enter("60");
		told();
		await click("more");
		expect(told()).toContain("61:increment-press");
	});

	it("tells the app which way a step goes, and the event behind each change", async () => {
		const seen: unknown[] = [];
		const { focus, press, click, type } = await drawNumberField({
			defaultValue: 5,
			onValueChange: (_, { direction, event }) =>
				void seen.push([direction, event && "name" in event ? event.name : event?.type]),
		});
		await focus("input");
		await press("Up");
		await press("Down");
		await type("1");
		await click("less");
		expect(seen).toEqual([
			[1, "up"],
			[-1, "down"],
			[undefined, undefined],
			[-1, "down"],
		]);
	});

	it("counts from new bounds and a new step", async () => {
		const { props, act, click, value, locked } = await drawNumberField({ value: 5, max: 5 });
		expect(locked()).toEqual([false, true]);
		props.max = 20;
		props.step = 4;
		await act();
		expect(locked()).toEqual([false, false]);
		await click("more");
		expect(value()).toBe("9");
	});
});
