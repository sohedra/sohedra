import { describe, expect, it } from "vitest";

import { drawSlider } from "../../kit/kit-slider.js";

const two = { thumbs: [{}, {}] };

describe("Slider.Root", () => {
	it("starts at `min` without a value, and at `defaultValue`, which the app's `value` takes", async () => {
		const empty = await drawSlider({ min: 10 });
		expect([empty.shown(), empty.app.heldValue()]).toEqual(["10", 10]);
		const full = await drawSlider({ defaultValue: 40 });
		expect([full.shown(), full.app.heldValue()]).toEqual(["40", 40]);
	});

	it("follows a value the app sets, without telling it", async () => {
		const { props, act, bar, told } = await drawSlider({ value: 20 });
		props.value = 70;
		await act();
		expect(bar()).toBe("=======0...");
		expect(told()).toEqual([]);
	});

	it("shows a value beyond its range at the end, and steps from there", async () => {
		const { props, act, focus, press, shown, bar } = await drawSlider({ value: 300 });
		expect([shown(), bar()]).toEqual(["100", "==========0"]);
		props.value = -5;
		await act();
		expect(shown()).toBe("0");
		await focus("thumb 0");
		await press("Right");
		expect(shown()).toBe("1");
	});

	it("puts the values of a range in order, each inside the range", async () => {
		const { shown } = await drawSlider({ value: [120, 30], ...two });
		expect(shown()).toBe("30 – 100");
	});

	it("keeps a list of one value a list", async () => {
		const { click, focus, press, told } = await drawSlider({ defaultValue: [20] });
		await click("control", 5);
		await focus("thumb 0");
		await press("Right");
		expect(told()).toEqual([
			"[50]:track-press",
			"commit [50]:track-press",
			"[51]:keyboard",
			"commit [51]:keyboard",
		]);
	});

	it("keeps its value for an app that cancels each change, and commits nothing", async () => {
		const { click, dragTo, release, focus, press, shown, told } = await drawSlider({
			defaultValue: 20,
			onValueChange: (_, details) => details.cancel(),
		});
		await click("control", 6);
		await dragTo(2, 4);
		await release(4);
		await focus("thumb 0");
		await press("Right");
		expect(shown()).toBe("20");
		expect(told()).toEqual(["60:track-press", "40:drag", "21:keyboard"]);
	});

	it("commits the last value the app took, when it cancels the ones after", async () => {
		const { dragTo, release, told, shown } = await drawSlider({
			defaultValue: 20,
			onValueChange: (next, details) => {
				if ((next as number) > 50) {
					details.cancel();
				}
			},
		});
		await dragTo(2, 5, 8);
		await release(8);
		expect(shown()).toBe("50");
		expect(told().at(-1)).toBe("commit 50:drag");
	});

	it("stays where the app keeps it, though the mouse goes on", async () => {
		const { dragTo, release, shown } = await drawSlider({
			value: 20,
			accepts: (next) => (next as number) <= 40,
		});
		await dragTo(2, 4, 8);
		expect(shown()).toBe("40");
		await release(8);
		expect(shown()).toBe("40");
	});

	it("tells the app which thumb changed the value, and the event behind it", async () => {
		const seen: unknown[] = [];
		const { click, focus, press } = await drawSlider({
			defaultValue: [20, 60],
			...two,
			onValueChange: (_, { activeThumbIndex, event }) =>
				void seen.push([activeThumbIndex, event && "name" in event ? event.name : event?.type]),
		});
		await click("control", 8);
		await focus("thumb 0");
		await press("Left");
		expect(seen).toEqual([
			[1, "down"],
			[0, "left"],
		]);
	});

	it("follows a new range and a new step", async () => {
		const { props, act, bar, click, shown } = await drawSlider({ value: 50 });
		props.max = 200;
		props.step = 25;
		await act();
		expect(bar()).toBe("===0.......");
		await click("control", 6);
		expect(shown()).toBe("125");
	});
});
