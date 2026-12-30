import { describe, expect, it } from "vitest";

import { type AppProps, drawTooltip } from "../../kit/kit-tooltip.js";

/** Longer than a mouse may rest on its way to the tooltip. */
const AWAY_MS = 80;

describe("Tooltip.Trigger under the mouse", () => {
	it("opens the tooltip above it, leaves focus alone, and closes it once the mouse left", async () => {
		const { focus, hover, leave, wait, isShown, boxOf, linesOf, focused, told } =
			await drawTooltip();
		await focus("before");
		await hover("Bold");
		expect(linesOf("tip Bold")).toEqual(["About Bold"]);
		const [, y, , height] = boxOf("tip Bold");
		expect(y + height).toBe(boxOf("Bold")[1]);
		expect(linesOf("Bold")).toEqual(["Bold*"]);
		await leave();
		await wait(AWAY_MS);
		expect(isShown()).toBe(false);
		expect(focused()).toBe("before");
		expect(told()).toEqual(["Bold:true:trigger-hover", "Bold:false:trigger-hover"]);
	});

	it("waits 600 ms by default for the mouse to rest", async () => {
		const { hover, wait, isShown } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { delay: undefined } }],
		});
		await hover("Bold");
		await wait(450);
		expect(isShown()).toBe(false);
		await wait(250);
		expect(isShown()).toBe(true);
	});

	it("waits for `delay` again as the mouse moves on, and doesn't open for one that passes", async () => {
		const { hover, leave, wait, told } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { delay: 300 } }],
		});
		await hover("Bold", 0);
		await wait(200);
		await hover("Bold", 3);
		await wait(150);
		await leave();
		await wait(350);
		expect(told()).toEqual([]);
	});

	it("waits for `closeDelay`, and stays when the mouse is back in time", async () => {
		const { hover, leave, wait, isShown } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { closeDelay: 300 } }],
		});
		await hover("Bold");
		await leave();
		await wait(100);
		expect(isShown()).toBe(true);
		await hover("Bold");
		await wait(350);
		expect(isShown()).toBe(true);
		await leave();
		await wait(450);
		expect(isShown()).toBe(false);
	});

	it("keeps the tooltip while the mouse is on that, and closes it from there", async () => {
		const { hover, leave, wait, isShown } = await drawTooltip();
		await hover("Bold");
		await hover("tip Bold", 3);
		await wait(AWAY_MS);
		expect(isShown()).toBe(true);
		await leave();
		await wait(AWAY_MS);
		expect(isShown()).toBe(false);
	});

	it("closes it as the mouse goes onto that with `disableHoverablePopup`", async () => {
		const { hover, wait, isShown } = await drawTooltip({
			tips: [{ name: "Bold", root: { disableHoverablePopup: true } }],
		});
		await hover("Bold");
		await hover("tip Bold", 3);
		await wait(AWAY_MS);
		expect(isShown()).toBe(false);
	});

	it("tells of the mouse on it once, also where the tooltip covers it", async () => {
		const { moveTo, wait, told } = await drawTooltip({
			tips: [
				{
					name: "Bold",
					root: { disableHoverablePopup: true },
					button: { height: 5, paddingX: 3 },
				},
			],
			// The tooltip covers the trigger's first rows.
			positioner: { sideOffset: -3 },
		});
		for (const [dx, dy] of [
			[4, 4],
			[0, 4],
			[4, 1],
			[5, 0],
			[4, 4],
		] as const) {
			await moveTo("Bold", { dx, dy });
		}
		await wait(AWAY_MS);
		expect(told()).toEqual(["Bold:true:trigger-hover"]);
	});

	it("opens it again after the mouse left over the tooltip, which covers the trigger", async () => {
		const { hover, leave, wait, told } = await drawTooltip({
			tips: [{ name: "Bold", button: { height: 5 } }],
			positioner: { sideOffset: -2 },
		});
		await hover("Bold");
		await hover("tip Bold", 3);
		await leave();
		await wait(AWAY_MS);
		await hover("Bold");
		expect(told()).toEqual([
			"Bold:true:trigger-hover",
			"Bold:false:trigger-hover",
			"Bold:true:trigger-hover",
		]);
	});

	it("doesn't open it again under a mouse that rests, once it was closed", async () => {
		const { app, act, hover, leave, wait, isShown } = await drawTooltip({ open: false });
		await hover("Bold");
		await act(() => app.setOpen(false));
		await hover("Bold", 3);
		await wait(AWAY_MS);
		expect(isShown()).toBe(false);
		await leave();
		await hover("Bold");
		expect(isShown()).toBe(true);
	});

	it("opens nothing after all when the app takes it away while the hover waits", async () => {
		const { props, hover, wait, told } = await drawTooltip({
			tips: [{ name: "Bold", trigger: { delay: 200 } }],
		});
		await hover("Bold");
		props.mounted = false;
		await wait(300);
		expect(told()).toEqual([]);
	});

	describe("a press", () => {
		it("closes the tooltip, which stays closed until the mouse comes back", async () => {
			const { hover, click, leave, wait, isShown, told } = await drawTooltip();
			await hover("Bold");
			await click("Bold");
			await hover("Bold", 3);
			await wait(AWAY_MS);
			expect(isShown()).toBe(false);
			expect(told()).toEqual(["Bold:true:trigger-hover", "Bold:false:trigger-press", "Bold"]);
			await leave();
			await hover("Bold");
			expect(isShown()).toBe(true);
		});

		it("before the delay is over keeps it from opening", async () => {
			const { hover, click, wait, told } = await drawTooltip({
				tips: [{ name: "Bold", trigger: { delay: 200 } }],
			});
			await hover("Bold");
			await click("Bold");
			await wait(300);
			expect(told()).toEqual(["Bold"]);
		});

		it("changes nothing with `closeOnClick={false}`", async () => {
			const { hover, click, wait, isShown, told } = await drawTooltip({
				tips: [{ name: "Bold", trigger: { delay: 200, closeOnClick: false } }],
			});
			await hover("Bold");
			await click("Bold");
			await wait(300);
			expect(isShown()).toBe(true);
			await click("Bold");
			expect(isShown()).toBe(true);
			expect(told()).toEqual(["Bold", "Bold:true:trigger-hover", "Bold"]);
		});
	});

	describe("with `trackCursorAxis`", () => {
		type Trigger = NonNullable<AppProps["tips"]>[number]["trigger"];
		const tipsWith = (trackCursorAxis: "none" | "x" | "y" | "both", trigger: Trigger = {}) => [
			{
				name: "Bold",
				root: { trackCursorAxis },
				trigger,
				button: { marginLeft: 10, width: 20, height: 5 },
			},
		];
		const draw = (axis: "x" | "y" | "both", trigger?: Trigger) =>
			drawTooltip({ tips: tipsWith(axis, trigger) });

		it.each([
			{ axis: "x", by: [6, 0] },
			{ axis: "y", by: [0, 2] },
			{ axis: "both", by: [6, 2] },
		] as const)("$axis follows the mouse on that alone: $by", async ({ axis, by }) => {
			const { moveTo, boxOf } = await draw(axis);
			await moveTo("Bold", { dx: 5, dy: 1 });
			const [x, y] = boxOf("tip Bold");
			await moveTo("Bold", { dx: 11, dy: 3 });
			expect(boxOf("tip Bold").slice(0, 2)).toEqual([x + by[0], y + by[1]]);
		});

		it("opens where the mouse rests in the end, and follows it off the trigger until it closes", async () => {
			const { moveTo, wait, boxOf, isShown } = await draw("x", { delay: 100, closeDelay: 300 });
			await moveTo("Bold", { dx: 5, dy: 1 });
			await moveTo("Bold", { dx: 12, dy: 1 });
			await wait(200);
			const [x] = boxOf("tip Bold");
			await moveTo("Bold", { dx: 5, dy: 1 });
			expect(boxOf("tip Bold")[0]).toBe(x - 7);
			await moveTo("Bold", { dx: 25, dy: 1 });
			expect(isShown()).toBe(true);
			expect(boxOf("tip Bold")[0]).toBe(x + 13);
		});

		it("lets the mouse go onto the tooltip, which then stays where it is", async () => {
			const { moveTo, wait, boxOf, isShown } = await draw("x");
			await moveTo("Bold", { dx: 10, dy: 0 });
			const place = boxOf("tip Bold");
			await moveTo("tip Bold", { dx: 9, dy: 2 });
			await wait(AWAY_MS);
			expect(isShown()).toBe(true);
			expect(boxOf("tip Bold")).toEqual(place);
		});

		it("goes back to its trigger once the app no longer has it follow", async () => {
			const { props, act, moveTo, boxOf } = await draw("x");
			await moveTo("Bold", { dx: 18, dy: 1 });
			props.tips = tipsWith("none");
			await act();
			const [x, , width] = boxOf("tip Bold");
			const [left, , whole] = boxOf("Bold");
			expect(x + width / 2).toBe(left + whole / 2);
		});

		it("opens beside the mouse, not where it was the last time", async () => {
			const { moveTo, leave, wait, boxOf } = await draw("x");
			await moveTo("Bold", { dx: 15, dy: 1 });
			const [far] = boxOf("tip Bold");
			await leave();
			await wait(AWAY_MS);
			await moveTo("Bold", { dx: 5, dy: 1 });
			expect(boxOf("tip Bold")[0]).toBe(far - 10);
		});

		it("lies at its trigger when Tab opens it, wherever the mouse was", async () => {
			const { moveTo, leave, wait, tabTo, press, boxOf } = await draw("x");
			await tabTo();
			const [atTrigger] = boxOf("tip Bold");
			await press("Tab");
			await wait(20);
			await moveTo("Bold", { dx: 2, dy: 1 });
			expect(boxOf("tip Bold")[0]).not.toBe(atTrigger);
			await leave();
			await wait(AWAY_MS);
			await tabTo();
			expect(boxOf("tip Bold")[0]).toBe(atTrigger);
		});

		it("closes on both axes as the mouse leaves the trigger over the tooltip", async () => {
			const { moveTo, wait, isShown } = await draw("both");
			await moveTo("Bold", { dx: 5, dy: 0 });
			await moveTo("Bold", { dx: 5, dy: -2 });
			await wait(AWAY_MS);
			expect(isShown()).toBe(false);
		});
	});
});
