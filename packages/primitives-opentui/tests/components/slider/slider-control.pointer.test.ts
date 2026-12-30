import { type MouseButton, MouseButtons } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import { type AppProps, drawSlider } from "../../kit/kit-slider.js";

describe("Slider.Control", () => {
	describe("pressed beside the thumb", () => {
		it("moves the thumb there at once, focuses it, and commits once let go", async () => {
			const { hold, release, bar, told, focused } = await drawSlider({ defaultValue: 20 });
			await hold("control", { dx: 6 });
			expect(bar()).toBe("======●....");
			expect(focused()).toBe("thumb 0");
			expect(told()).toEqual(["60:track-press"]);
			await release(6);
			expect(told()).toEqual(["commit 60:track-press"]);
		});

		it("reaches both of its ends", async () => {
			const { click, shown } = await drawSlider({ defaultValue: 20 });
			await click("control", 10);
			expect(shown()).toBe("100");
			await click("control", 0);
			expect(shown()).toBe("0");
		});

		it("moves the thumb there from a label on it too", async () => {
			const { hold, moveTo, told } = await drawSlider({ defaultValue: 20, isLabelInside: true });
			await hold("inner label");
			await moveTo("inner label", { dx: 2 });
			expect(told()).toEqual(["50:track-press", "70:drag"]);
		});

		it("goes to the closest step from `min`", async () => {
			const { click, shown } = await drawSlider({ defaultValue: 5, min: 5, max: 25, step: 5 });
			await click("control", 3);
			expect(shown()).toBe("10");
			await click("control", 4);
			expect(shown()).toBe("15");
		});
	});

	describe("pressed on the thumb", () => {
		it("takes hold of it and changes nothing", async () => {
			const { click, told, focused, shown } = await drawSlider({ defaultValue: 53 });
			await click("thumb 0", 0);
			expect(focused()).toBe("thumb 0");
			expect(told()).toEqual([]);
			expect(shown()).toBe("53");
		});

		it.each([
			{ name: "wide", props: { thumbs: [{ width: 3 }] }, dx: 1, dy: 0 },
			{
				name: "tall",
				props: { orientation: "vertical" as const, thumbs: [{ height: 3 }] },
				dx: 0,
				dy: 1,
			},
		])("keeps the cell of a $name thumb under the mouse", async ({ props, dx, dy }) => {
			const { hold, moveTo, boxOf } = await drawSlider({ defaultValue: 50, ...props });
			const [x, y] = boxOf("thumb 0");
			await hold("thumb 0", { dx: dx * 2, dy: dy * 2 });
			await moveTo("thumb 0", { dx: dx * 4, dy: dy * 4 });
			expect(boxOf("thumb 0").slice(0, 2)).toEqual([x + dx * 2, y + dy * 2]);
		});
	});

	describe("dragged", () => {
		it("follows the mouse, tells of each change once, and commits the last", async () => {
			const { dragTo, release, bar, told } = await drawSlider({ defaultValue: 20 });
			await dragTo(2, 3, 3, 5);
			expect(told()).toEqual(["30:drag", "50:drag"]);
			expect(bar()).toBe("=====●.....");
			await release(5);
			expect(told()).toEqual(["commit 50:drag"]);
			expect(bar()).toBe("=====0.....");
		});

		it("stays at its ends while the mouse is beyond them, and is let go there", async () => {
			const { dragTo, moveTo, letGo, told, shown } = await drawSlider({ defaultValue: 80 });
			await dragTo(8, 30);
			expect(shown()).toBe("100");
			await moveTo("control", { dx: -4, dy: 6 });
			expect(shown()).toBe("0");
			told();
			await letGo("control", { dx: -4, dy: 6 });
			expect(told()).toEqual(["commit 0:drag"]);
			await moveTo("control", { dx: 5 });
			expect(told()).toEqual([]);
		});

		it("commits nothing when nothing changed", async () => {
			const { dragTo, release, told } = await drawSlider({ defaultValue: 20 });
			await dragTo(2, 2);
			await release(2);
			expect(told()).toEqual([]);
		});

		it.each([
			{ name: "is disabled", change: { disabled: true } },
			{ name: "loses its control", change: { hasControl: false } },
			{ name: "goes", change: { mounted: false } },
		])("stops without a commit once the slider $name", async ({ change }) => {
			const { props, act, dragTo, moveTo, letGo, told, app } = await drawSlider({
				defaultValue: 20,
			});
			await dragTo(2, 4);
			told();
			Object.assign(props, change);
			await act();
			await moveTo("label", { dx: 8 });
			await letGo("label", { dx: 8 });
			expect(told()).toEqual([]);
			expect(app.heldValue()).toBe(40);
		});

		it("doesn't go on by itself when the slider is enabled again", async () => {
			const { props, act, dragTo, moveTo, told } = await drawSlider({ defaultValue: 20 });
			await dragTo(2, 4);
			props.disabled = true;
			await act();
			props.disabled = false;
			await act();
			told();
			await moveTo("control", { dx: 8 });
			expect(told()).toEqual([]);
		});
	});

	it("runs from the bottom to the top when it is vertical", async () => {
		const { hold, moveTo, bar, shown } = await drawSlider({
			defaultValue: 30,
			orientation: "vertical",
		});
		expect(bar()).toBe(".......0===");
		await hold("control", { dy: 2 });
		expect(shown()).toBe("80");
		await moveTo("control", { dx: 9, dy: 9 });
		expect(bar()).toBe(".........●=");
		await moveTo("control", { dy: -3 });
		expect(shown()).toBe("100");
	});

	it("runs from right to left in right-to-left text", async () => {
		const { hold, moveTo, bar } = await drawSlider({ defaultValue: 20, direction: "rtl" });
		expect(bar()).toBe("........0==");
		await hold("control", { dx: 4 });
		expect(bar()).toBe("....●======");
		await moveTo("control", { dx: 1 });
		expect(bar()).toBe(".●=========");
	});

	it("measures itself again after it got another size", async () => {
		const { props, act, click, shown, bar } = await drawSlider({ defaultValue: 50 });
		props.control = { width: 21 };
		await act();
		expect(bar()).toBe("==========0..........");
		await click("control", 5);
		expect(shown()).toBe("25");
	});

	it.each<{ name: string; props: AppProps; button: MouseButton }>([
		{ name: "while it is disabled", props: { disabled: true }, button: 0 },
		{ name: "for another mouse button", props: {}, button: MouseButtons.RIGHT },
		{
			name: "for an app that prevents the press",
			props: {
				control: { onMouseDown: (event) => event.preventDefault() },
			},
			button: 0,
		},
		{ name: "without a thumb", props: { thumbs: [] }, button: 0 },
	])("does nothing $name", async ({ props, button }) => {
		const { hold, moveTo, letGo, told } = await drawSlider({ defaultValue: 20, ...props });
		await hold("control", { dx: 6, button });
		await moveTo("control", { dx: 8 });
		await letGo("control", { dx: 8, button });
		expect(told()).toEqual([]);
	});
});
