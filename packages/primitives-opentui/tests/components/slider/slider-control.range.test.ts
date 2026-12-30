import { describe, expect, it } from "vitest";

import { drawSlider } from "../../kit/kit-slider.js";

const two = { defaultValue: [20, 60], thumbs: [{}, {}] };

describe("Slider.Control with several thumbs", () => {
	it("moves the one closest to the press, and only it", async () => {
		const { click, bar, focused, told } = await drawSlider(two);
		expect(bar()).toBe("..0===1....");
		await click("control", 8);
		expect(focused()).toBe("thumb 1");
		await click("control", 0);
		expect(focused()).toBe("thumb 0");
		expect(told()).toEqual([
			"[20,80]:track-press",
			"commit [20,80]:track-press",
			"[0,80]:track-press",
			"commit [0,80]:track-press",
		]);
		expect(bar()).toBe("0=======1..");
	});

	it("moves the last one from the middle between them", async () => {
		const { click, focused } = await drawSlider(two);
		await click("control", 4);
		expect(focused()).toBe("thumb 1");
	});

	it("moves the closest one of a vertical slider, too", async () => {
		const { hold, bar } = await drawSlider({ ...two, orientation: "vertical" });
		expect(bar()).toBe("....1===0..");
		await hold("control", { dy: 10 });
		expect(bar()).toBe("....1=====●");
	});

	it("drags the one in the middle of three", async () => {
		const { dragTo, bar } = await drawSlider({
			defaultValue: [10, 50, 90],
			thumbs: [{}, {}, {}],
		});
		await dragTo(5, 7);
		expect(bar()).toBe(".0=====●=2.");
	});

	it("pushes the others along, and leaves them there on the way back", async () => {
		const { dragTo, moveTo, release, told, shown } = await drawSlider(two);
		await dragTo(2, 8);
		expect(shown()).toBe("80 – 80");
		await moveTo("control", { dx: 3 });
		expect(shown()).toBe("30 – 80");
		told();
		await release(3);
		expect(told()).toEqual(["commit [30,80]:drag"]);
	});

	it('swaps with a neighbor under "swap", and focus goes with the one that is dragged', async () => {
		const { dragTo, moveTo, release, bar, focused, press, told } = await drawSlider({
			...two,
			thumbCollisionBehavior: "swap",
		});
		await dragTo(2, 5);
		expect(focused()).toBe("thumb 0");
		await moveTo("control", { dx: 8 });
		expect(bar()).toBe("......0=●..");
		expect(focused()).toBe("thumb 1");
		await moveTo("control", { dx: 3 });
		expect(focused()).toBe("thumb 0");
		await release(3);
		told();
		await press("Right");
		expect(told()[0]).toBe("[31,60]:keyboard");
	});

	it('stops at its neighbor under "none"', async () => {
		const { dragTo, moveTo, focused, shown } = await drawSlider({
			...two,
			thumbCollisionBehavior: "none",
		});
		await dragTo(2, 9);
		expect(shown()).toBe("60 – 60");
		expect(focused()).toBe("thumb 0");
		await moveTo("control", { dx: 1 });
		expect(shown()).toBe("10 – 60");
	});

	it.each([
		{ behavior: "push" as const, shown: "80 – 100" },
		{ behavior: "swap" as const, shown: "40 – 90" },
		{ behavior: "none" as const, shown: "40 – 60" },
	])("keeps minStepsBetweenValues apart under $behavior", async ({ behavior, shown: apart }) => {
		const { dragTo, shown } = await drawSlider({
			...two,
			thumbCollisionBehavior: behavior,
			minStepsBetweenValues: 20,
		});
		await dragTo(2, 9);
		expect(shown()).toBe(apart);
	});

	it("pulls apart thumbs that lie on each other at the maximum", async () => {
		const { dragTo, shown } = await drawSlider({ ...two, defaultValue: [100, 100] });
		await dragTo(10, 6);
		expect(shown()).toBe("60 – 100");
	});

	it("draws the thumb used last above the other", async () => {
		const { dragTo, release, focus, bar } = await drawSlider(two);
		await dragTo(2, 6);
		await release(6);
		await focus("note");
		expect(bar()).toBe("......0....");
	});

	it("leaves a disabled thumb alone: the press on the track goes to the other", async () => {
		const { click, dragTo, release, told, shown } = await drawSlider({
			...two,
			thumbs: [{ disabled: true }, {}],
		});
		await dragTo(2, 4);
		await release(4);
		expect(told()).toEqual([]);
		await click("control", 3);
		expect(shown()).toBe("20 – 30");
	});

	it("commits nothing when the other thumb goes before it is let go", async () => {
		const { props, act, dragTo, release, told } = await drawSlider({
			value: [20, 60],
			thumbs: [{}, {}],
		});
		await dragTo(2, 3);
		props.value = [30];
		props.thumbs = [{}];
		await act();
		told();
		await release(3);
		expect(told()).toEqual([]);
	});

	it("keeps the value the app sets when a thumb goes while it is dragged", async () => {
		const { props, act, dragTo, moveTo, release, told, shown } = await drawSlider({
			value: [20, 60],
			thumbs: [{}, {}],
		});
		await dragTo(6, 7);
		props.value = [20];
		props.thumbs = [{}];
		await act();
		told();
		await moveTo("control", { dx: 9 });
		await release(9);
		expect(told()).toEqual([]);
		expect(shown()).toBe("20");
	});
});
