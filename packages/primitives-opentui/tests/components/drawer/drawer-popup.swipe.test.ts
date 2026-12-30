import type { MouseEvent } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { dragging, type DrawerAppProps, drawDrawer } from "../../kit/kit-drawer.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DrawerNested from "./fixtures/drawer-nested.svelte";
import DrawerWithControls from "./fixtures/drawer-with-controls.svelte";

const draw = ({ root, ...props }: DrawerAppProps = {}) =>
	drawDrawer({ ...props, root: { defaultOpen: true, ...root } });

describe("Drawer.Popup", () => {
	describe.each([
		{ side: "bottom", grip: [1, 0], way: [0, 1], back: [0, -1], at: [0, 12], size: 12 },
		{ side: "top", grip: [1, 11], way: [0, -1], back: [0, 1], at: [0, 0], size: 12 },
		{ side: "left", grip: [19, 3], way: [-1, 0], back: [1, 0], at: [0, 0], size: 20 },
		{ side: "right", grip: [0, 3], way: [1, 0], back: [-1, 0], at: [40, 0], size: 20 },
	] as const)("at the $side", ({ side, grip, way, back, at, size }) => {
		const by = (cells: number, [x, y]: readonly [number, number] = way) =>
			[x * cells, y * cells] as const;
		const past = size / 2 + 1;

		it("follows the mouse, and closes once it is let go past half its size", async () => {
			const { log, grab, pull, rest, letGo, boxOf, isOpen } = await draw({ side });
			await grab("popup", ...grip);
			await pull(...by(past));
			expect(boxOf("popup").slice(0, 2)).toEqual([at[0] + way[0] * past, at[1] + way[1] * past]);
			expect(isOpen()).toBe(true);
			await rest();
			await letGo();
			expect(isOpen()).toBe(false);
			expect(log).toEqual(["false:swipe"]);
		});

		it("goes back when it is let go before that, and doesn't go the other way", async () => {
			const { log, grab, pull, rest, letGo, boxOf } = await draw({ side });
			await grab("popup", ...grip);
			await pull(...by(3));
			await rest();
			await letGo();
			expect(boxOf("popup").slice(0, 2)).toEqual(at);
			await grab("popup", ...grip);
			await pull(...by(1, back));
			expect(boxOf("popup").slice(0, 2)).toEqual(at);
			await letGo();
			expect(log).toEqual([]);
		});

		it("closes on a fling that ends before that", async () => {
			const { log, grab, pull, letGo } = await draw({ side });
			await grab("popup", ...grip);
			await pull(...by(size / 2 - 1));
			await letGo();
			expect(log).toEqual(["false:swipe"]);
		});
	});

	it("goes back when the mouse changed its mind", async () => {
		const { log, grab, pull, rest, letGo, boxOf } = await draw();
		await grab("title");
		await pull(0, 9);
		await pull(0, -7);
		await rest();
		await letGo();
		expect(log).toEqual([]);
		expect(boxOf("popup")[1]).toBe(12);
	});

	it("stays where it is for a mouse that sets out along the other axis", async () => {
		const { log, grab, pull, letGo, boxOf } = await draw();
		await grab("title");
		await pull(4, 0);
		await pull(0, 9);
		expect(boxOf("popup")[1]).toBe(12);
		await letGo();
		expect(log).toEqual([]);
	});

	it("tells `render` that it is dragged, and gives focus back as a drag closed it", async () => {
		const screen = await drawScreen(DrawerWithControls, {}, { width: 60, height: 24 });
		const { press, focus, focused, linesOf } = screen;
		const { grab, pull, rest, letGo } = dragging(screen);
		await focus("trigger");
		await press("Enter");
		expect(linesOf("state")).toEqual(["at rest"]);
		await grab("grip");
		await pull(0, 10);
		expect(linesOf("state")).toEqual(["dragged"]);
		await rest();
		await letGo();
		expect(linesOf("popup")).toBeNull();
		expect(focused()).toBe("trigger");
		await press("Enter");
		expect(linesOf("state")).toEqual(["at rest"]);
	});

	it("goes back when the app cancels the close, and when it holds on to `open`", async () => {
		const canceled = await draw({ root: { onOpenChange: (_, details) => details.cancel() } });
		await canceled.drag("title", 0, 9);
		expect(canceled.boxOf("popup")[1]).toBe(12);
		const held = await drawDrawer({ open: true, keepsOpen: true });
		await held.drag("title", 0, 9);
		expect(held.log).toEqual(["false:swipe"]);
		expect(held.isOpen()).toBe(true);
		expect(held.boxOf("popup")[1]).toBe(12);
		await held.drag("title", 0, 9);
		expect(held.log).toHaveLength(2);
	});

	it("opens at its place again after a drag closed it, kept mounted or not", async () => {
		for (const keepMounted of [true, false]) {
			const { drag, click, isOpen, boxOf } = await draw({ keepMounted });
			await drag("title", 0, 9);
			expect(isOpen()).toBe(false);
			await click("trigger");
			expect(boxOf("popup")[1]).toBe(12);
		}
	});

	it("lets go of the mouse as Escape closes it, and takes it no more while the app keeps it shown", async () => {
		const { log, app, act, grab, pull, letGo, press, drag, boxOf } = await draw({
			root: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			},
		});
		await grab("title");
		await pull(0, 3);
		await press("Escape");
		await pull(0, 5);
		expect(boxOf("popup")[1]).toBe(15);
		await letGo();
		await drag("title", 0, 4);
		expect(boxOf("popup")[1]).toBe(15);
		expect(log).toEqual(["false:escape-key"]);
		await act(() => app.setOpen(true));
		expect(boxOf("popup")[1]).toBe(12);
	});

	it("at a side is dragged past half its width too when it is given snap points, which it has none of", async () => {
		const { log, drag, boxOf } = await draw({ side: "left", root: { snapPoints: [4, 10] } });
		await drag("title", -2, 0);
		expect(boxOf("popup")[0]).toBe(0);
		expect(log).toEqual([]);
		const {
			boxOf: at,
			grab,
			pull,
			rest,
			letGo,
			isOpen,
		} = await draw({
			side: "right",
			root: { snapPoints: [4, 10] },
		});
		await grab("title");
		await pull(11, 0);
		expect(at("popup")[0]).toBe(51);
		await rest();
		await letGo();
		expect(isOpen()).toBe(false);
	});

	it("selects words in its Content, where the mouse drags nothing", async () => {
		const { log, grab, pull, letGo, boxOf, setup } = await draw();
		await grab("words", 0);
		await pull(4, 0);
		await pull(0, 6);
		expect(boxOf("popup")[1]).toBe(12);
		await letGo();
		expect(setup.renderer.getSelection()?.getSelectedText()).toContain("Pick");
		expect(log).toEqual([]);
	});

	it("isn't dragged by a press that the app prevented", async () => {
		const onMouseDown = (event: MouseEvent) => event.preventDefault();
		const { log, drag, boxOf } = await draw({ popup: { onMouseDown } });
		await drag("title", 0, 9);
		expect(boxOf("popup")[1]).toBe(12);
		expect(log).toEqual([]);
	});

	it("isn't dragged without a Viewport, nor by another button", async () => {
		const bare = await draw({ viewport: false, popup: { height: 12 } });
		await bare.drag("title", 0, 9);
		expect(bare.boxOf("popup")[1]).toBe(0);
		expect(bare.log).toEqual([]);
		const { act, mouse, boxOf, log } = await draw();
		const [x, y] = boxOf("title");
		await act(() => mouse.drag(x, y, x, y + 9, 2));
		expect(boxOf("popup")[1]).toBe(12);
		expect(log).toEqual([]);
	});

	it("tells the drawer around it while it is dragged, which can be dragged once it closed", async () => {
		const screen = await drawScreen(DrawerNested, {}, { width: 60, height: 24 });
		const { log, click, linesOf, press, boxOf } = screen;
		const { grab, pull, rest, letGo, drag } = dragging(screen);
		await click("trigger outer");
		await click("trigger inner");
		await grab("grip inner");
		await pull(0, 2);
		expect(linesOf("state outer")).toEqual(["inner open, inner dragged"]);
		await rest();
		await letGo();
		expect(linesOf("state outer")).toEqual(["inner open"]);
		await grab("grip inner");
		await pull(0, 2);
		await press("Escape");
		expect(linesOf("state outer")).toEqual(["-"]);
		await letGo();
		await drag("grip outer", 0, 2);
		expect(boxOf("popup outer")[1]).toBe(12);
		await drag("grip outer", 0, 8);
		expect(log.at(-1)).toBe("outer:false:swipe");
	});

	it("isn't dragged while a drawer in it is open, though that leaves it the mouse", async () => {
		const screen = await drawScreen(
			DrawerNested,
			{ isInnerBeside: true },
			{ width: 60, height: 24 },
		);
		const { click, press, boxOf, linesOf } = screen;
		const { grab, pull, letGo, drag } = dragging(screen);
		await click("trigger outer");
		await click("trigger inner");
		await drag("grip outer", 0, 2);
		await grab("grip outer");
		await pull(0, 8);
		expect(boxOf("popup outer")[1]).toBe(12);
		await letGo();
		expect(linesOf("popup outer")).not.toBeNull();
		await press("Escape");
		await grab("grip outer");
		await pull(0, 8);
		expect(boxOf("popup outer")[1]).toBe(20);
	});

	describe("with controls", () => {
		const drawControls = async () => {
			const screen = await drawScreen(
				DrawerWithControls,
				{ defaultOpen: true },
				{ width: 60, height: 24 },
			);
			return { ...screen, ...dragging(screen), top: () => screen.boxOf("popup")[1] };
		};

		it.each(["row 1", "wrap", "name", "close", "scroller", "thumb", "track", "off", "area"])(
			"isn't dragged by %s",
			async (id) => {
				const { log, drag, linesOf, top } = await drawControls();
				const before = top();
				await drag(id, 0, 10);
				expect(linesOf("popup")).not.toBeNull();
				expect(top()).toBe(before);
				expect(log.filter((entry) => entry.startsWith("false"))).toEqual([]);
			},
		);

		it("leaves its list the mouse and the wheel", async () => {
			const { log, act, mouse, click, boxOf, linesOf } = await drawControls();
			await click("row 1");
			expect(log).toEqual(["row 1"]);
			const [x, y] = boxOf("scroller");
			expect(linesOf("scroller")![0]).toBe("line 0");
			await act(() => mouse.scroll(x, y, "down"));
			expect(linesOf("scroller")![0]).toBe("line 1");
		});

		it("stays open and put as a select in it is used", async () => {
			const { log, click, press, linesOf, top } = await drawControls();
			const before = top();
			await click("unit");
			await press("Escape");
			expect(linesOf("units")).toBeNull();
			await click("unit");
			await click("nano");
			expect(linesOf("unit")).toEqual(["nano"]);
			expect(top()).toBe(before);
			expect(log).toEqual([]);
			await press("Escape");
			expect(log).toEqual(["false:escape-key"]);
		});

		it("that isn't modal stays open as focus goes into a select in it", async () => {
			const { log, focus, press, linesOf } = await drawScreen(
				DrawerWithControls,
				{ defaultOpen: true, modal: false },
				{ width: 60, height: 24 },
			);
			await focus("unit");
			await press("Enter");
			expect(linesOf("units")).toEqual(["nano"]);
			await press("Enter");
			expect(linesOf("unit")).toEqual(["nano"]);
			expect(log).toEqual([]);
		});

		it("leaves its slider a drag that goes across, up and down", async () => {
			const { log, grab, pull, letGo, top } = await drawControls();
			const before = top();
			await grab("thumb", 0);
			await pull(4, 0);
			await pull(0, 6);
			await letGo();
			expect(log.some((entry) => entry.startsWith("size "))).toBe(true);
			expect(top()).toBe(before);
		});
	});
});
