import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ToastAnchored from "./fixtures/toast-anchored.svelte";

const SCREEN = { width: 40, height: 16 };

describe("Toast.Positioner", () => {
	it("places its toast above its anchor, and follows that as it moves", async () => {
		const { props, act, click, boxOf, linesOf } = await drawScreen(ToastAnchored, {}, SCREEN);
		await click("copy");
		expect(linesOf("copied")).toEqual(["Copied!"]);
		const [x, y] = boxOf("copy");
		expect(boxOf("place").slice(0, 2)).toEqual([x + 1, y - 1]);
		props.top = 9;
		await act();
		expect(boxOf("place")[1]).toBe(boxOf("copy")[1] - 1);
	});

	it.each([
		{ from: "the toast", carried: { side: "right" }, own: {} },
		{ from: "its own props, over the toast's", carried: { side: "left" }, own: { side: "right" } },
	] as const)("takes its place from $from", async ({ carried, own }) => {
		const { click, boxOf } = await drawScreen(ToastAnchored, { carried, own }, SCREEN);
		await click("copy");
		const [x, y, width] = boxOf("copy");
		expect(boxOf("place").slice(0, 2)).toEqual([x + width, y]);
	});

	it("has a toast without an anchor lie in the Viewport", async () => {
		const { click, boxOf, linesOf } = await drawScreen(ToastAnchored, { hasAnchor: false }, SCREEN);
		await click("copy");
		expect(linesOf("copied")).toEqual(["Copied!"]);
		expect(boxOf("place").slice(0, 2)).toEqual([0, 0]);
	});

	it("tells its content and the arrow the side it got, where there is room", async () => {
		const { click, linesOf, boxOf } = await drawScreen(ToastAnchored, { top: 0 }, SCREEN);
		await click("copy");
		expect(boxOf("place")[1]).toBe(1);
		expect(linesOf("side")).toEqual(["bottom"]);
		expect(linesOf("arrow")).toEqual(["^"]);
	});

	it("has a toast that the mouse doesn't drag", async () => {
		const { act, mouse, click, boxOf, linesOf } = await drawScreen(
			ToastAnchored,
			{ carried: { side: "right" } },
			SCREEN,
		);
		await click("copy");
		const [x, y] = boxOf("copied");
		await act(() => mouse.drag(x, y, x + 9, y));
		expect(boxOf("copied").slice(0, 2)).toEqual([x, y]);
		expect(linesOf("copied")).toEqual(["Copied!"]);
	});
});
