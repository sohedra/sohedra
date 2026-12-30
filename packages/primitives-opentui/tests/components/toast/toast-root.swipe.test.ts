import type { MouseEvent } from "@opentui/core";
import { describe, expect, it } from "vitest";

import type { ToastRootProps } from "../../../src/index.js";
import { dragging } from "../../kit/kit-drawer.js";
import { drawToasts, type ToastAppProps } from "../../kit/kit-toast.js";

interface Case {
	way?: string;
	swipeDirection?: ToastRootProps["swipeDirection"];
	/** How far the mouse goes: columns, then rows. */
	by: [number, number];
	closes?: boolean;
}

/** Two toasts in a column of 20 cells, 20 cells from the screen's edges. */
async function draw({ viewport, ...props }: ToastAppProps = {}) {
	const toasts = await drawToasts({ viewport: { top: 8, right: 20, ...viewport }, ...props });
	await toasts.add({ id: "old", title: "Old" });
	await toasts.add({ id: "new", title: "New" });
	return { ...toasts, ...dragging(toasts), placeOf: (id: string) => toasts.boxOf(id).slice(0, 2) };
}

describe("Toast.Root", () => {
	it.each([
		{ way: "right", by: [6, 0] },
		{ way: "down", by: [0, 3] },
	] satisfies Case[])(
		"follows the mouse $way, and closes once it is let go far enough",
		async ({ by }) => {
			const { grab, pull, letGo, placeOf, shown } = await draw();
			const [x, y] = placeOf("old") as [number, number];
			await grab("old title");
			await pull(...by);
			expect(placeOf("old")).toEqual([x + by[0], y + by[1]]);
			expect(shown()).toEqual(["New", "Old"]);
			await letGo();
			expect(shown()).toEqual(["New"]);
		},
	);

	it("goes back when it is let go before that, or the mouse changed its mind", async () => {
		const { drag, grab, pull, letGo, placeOf, shown } = await draw();
		const before = placeOf("old");
		await drag("old title", 4, 0);
		await grab("old title");
		await pull(9, 0);
		await pull(-3, 0);
		await letGo();
		expect(placeOf("old")).toEqual(before);
		expect(shown()).toEqual(["New", "Old"]);
	});

	it("goes along one axis only, the one the mouse set out on, and hardly another way", async () => {
		const { grab, pull, letGo, placeOf, shown } = await draw();
		const [x, y] = placeOf("old") as [number, number];
		await grab("old title");
		await pull(3, 0);
		await pull(0, 5);
		expect(placeOf("old")).toEqual([x + 3, y]);
		await letGo();
		await grab("old title");
		await pull(-9, 0);
		expect(placeOf("old")[0]).toBe(x - 1);
		await letGo();
		expect(shown()).toEqual(["New", "Old"]);
	});

	it.each([
		{ swipeDirection: "left", by: [-6, 0], closes: true },
		{ swipeDirection: "left", by: [6, 0], closes: false },
		{ swipeDirection: ["up", "down"], by: [0, -3], closes: true },
		{ swipeDirection: ["up", "down"], by: [6, 0], closes: false },
		{ swipeDirection: [], by: [6, 0], closes: false },
	] satisfies Case[])(
		"with swipeDirection=$swipeDirection closes by $by: $closes",
		async ({ swipeDirection, by, closes }) => {
			const { drag, shown } = await draw({ toast: { swipeDirection } });
			await drag("old title", ...by);
			expect(shown()).toEqual(closes ? ["New"] : ["New", "Old"]);
		},
	);

	it("has its words selected where no way leads away", async () => {
		const { grab, pull, letGo, setup, linesOf } = await draw({ toast: { swipeDirection: [] } });
		await grab("old title", 0);
		await pull(3, 0);
		expect(linesOf("old drag")).toBeNull();
		await letGo();
		expect(setup.renderer.getSelection()?.getSelectedText()).toBe("Old");
	});

	it("tells `render` that it is dragged, and which way", async () => {
		const { grab, pull, letGo, linesOf } = await draw();
		expect(linesOf("old drag")).toBeNull();
		await grab("old title");
		await pull(2, 0);
		expect(linesOf("old drag")).toEqual(["right"]);
		await letGo();
		expect(linesOf("old drag")).toBeNull();
	});

	it("isn't dragged by its buttons, by another button, nor by a press the app prevented", async () => {
		const { act, mouse, grab, pull, letGo, drag, boxOf, shown, props } = await draw();
		await grab("old close", 0);
		await pull(6, 0);
		await letGo();
		const [x, y] = boxOf("old title");
		await act(() => mouse.pressDown(x, y, 2));
		await act(() => mouse.moveTo(x + 8, y));
		await act(() => mouse.release(x + 8, y, 2));
		props.toast = { onMouseDown: (event: MouseEvent) => event.preventDefault() };
		await act();
		await drag("old title", 6, 0);
		expect(shown()).toEqual(["New", "Old"]);
	});

	it("holds the time of all while the mouse drags it off them, and lets it run again after", async () => {
		const { grab, pull, wait, letGo, shown } = await draw({ provider: { timeout: 1000 } });
		await grab("old title");
		await pull(0, 8);
		await wait(5000);
		expect(shown()).toEqual(["New", "Old"]);
		await letGo();
		expect(shown()).toEqual(["New"]);
		await wait(1000);
		expect(shown()).toEqual([]);
	});

	it("lets the time run after a press on it ended beside the toasts", async () => {
		const { act, mouse, grab, wait, shown } = await draw({ provider: { timeout: 1000 } });
		await grab("old close", 0);
		await act(() => mouse.moveTo(1, 20));
		await act(() => mouse.release(1, 20));
		await act(() => mouse.moveTo(2, 20));
		await wait(1000);
		expect(shown()).toEqual([]);
	});

	it("gives focus back where it was before the mouse dragged it away", async () => {
		const { focus, drag, focused } = await draw();
		await focus("first");
		await drag("old title", 6, 0);
		expect(focused()).toBe("first");
	});

	it("is at its place again when it is added again as it goes", async () => {
		const { act, mouse, manager, grab, pull, placeOf } = await draw();
		const [x] = placeOf("old");
		await grab("old title");
		await pull(6, 0);
		await act(async () => {
			await mouse.release(0, 0);
			manager.add({ id: "old", title: "Old again" });
		});
		expect(placeOf("old")[0]).toBe(x);
	});
});
