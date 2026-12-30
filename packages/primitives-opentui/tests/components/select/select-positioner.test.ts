import type { ScrollBoxRenderable } from "@opentui/core";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectPlaced from "./fixtures/select-placed.svelte";
import SelectScrolled from "./fixtures/select-scrolled.svelte";

type PlacedProps = ComponentProps<typeof SelectPlaced>;
type Offset = Parameters<
	Extract<NonNullable<NonNullable<PlacedProps["positioner"]>["sideOffset"]>, Function>
>[0];

/** The open popup on a 40 by 16 screen, against a trigger of 6 by 1 at 16, 4 unless `props` say otherwise. */
async function drawPlaced(props: PlacedProps = {}, size = { width: 40, height: 16 }) {
	const select = await drawSelect(SelectPlaced, props, size);
	await select.click("trigger");
	return { ...select, at: () => select.boxOf("popup").slice(0, 2) };
}

describe("Select.Positioner", () => {
	it("puts the popup below the trigger, centered on it", async () => {
		const { boxOf, listed } = await drawPlaced();
		expect(boxOf("popup")).toEqual([15, 5, 8, 3]);
		expect(listed()).toEqual(["bottom", "Plan 0", "Plan 1"]);
	});

	it.each([
		{ side: "top", align: "start", at: [16, 1] },
		{ side: "bottom", align: "end", at: [14, 5] },
		{ side: "left", align: "center", at: [8, 3] },
		{ side: "right", align: "start", at: [22, 4] },
		{ side: "right", align: "end", at: [22, 2] },
	] as const)("puts it on the $side side, aligned with $align", async ({ side, align, at }) => {
		const placed = await drawPlaced({ positioner: { side, align } });
		expect(placed.at()).toEqual(at);
		expect(placed.listed()?.[0]).toBe(side);
	});

	it("moves it by `sideOffset` and `alignOffset`", async () => {
		const { at } = await drawPlaced({
			positioner: { align: "start", sideOffset: 2, alignOffset: 3 },
		});
		expect(at()).toEqual([19, 7]);
	});

	it("moves it by what functions of the trigger's and the popup's sizes return", async () => {
		const { at } = await drawPlaced({
			positioner: {
				align: "start",
				sideOffset: ({ anchor }: Offset) => anchor.height + 1,
				alignOffset: ({ anchor, positioner }: Offset) => positioner.width - anchor.width,
			},
		});
		expect(at()).toEqual([18, 7]);
	});

	it("keeps it below when it just fits there", async () => {
		const { at } = await drawPlaced({ top: 12 });
		expect(at()).toEqual([15, 13]);
	});

	describe("without room", () => {
		it("turns it to the other side, `collisionPadding` away from the edge", async () => {
			const { at, listed, linesOf } = await drawPlaced({ top: 14 });
			expect(at()).toEqual([15, 11]);
			expect(listed()?.[0]).toBe("top");
			expect(linesOf("says")).toEqual(["top"]);
			const padded = await drawPlaced({
				left: 34,
				positioner: { align: "start", collisionPadding: 1 },
			});
			expect(padded.at()).toEqual([31, 5]);
		});

		it("puts it at the screen's very edge by default", async () => {
			const { at } = await drawPlaced({ left: 34, positioner: { align: "start" } });
			expect(at()).toEqual([32, 5]);
		});

		it.each([
			{ direction: "ltr", side: "inline-end", left: 34, says: "inline-start" },
			{ direction: "rtl", side: "inline-end", left: 0, says: "inline-start" },
			{ direction: "ltr", side: "right", left: 34, says: "left" },
		] as const)(
			"gives an offset function the side it turned to, $side in $direction",
			async ({ direction, side, left, says }) => {
				const given: Record<string, string[]> = { side: [], align: [] };
				const tell = (offset: string) => (data: Offset) => {
					given[offset]!.push(`${data.side} ${data.align}`);
					return 0;
				};
				const { listed } = await drawPlaced({
					direction,
					left,
					positioner: {
						side,
						align: "end",
						sideOffset: tell("side"),
						alignOffset: tell("align"),
					},
				});
				expect(given.side!.at(-1)).toBe(`${says} end`);
				expect(given.align!.at(-1)).toBe(`${says} end`);
				expect(listed()?.[0]).toBe(says.replace("inline", "i"));
			},
		);

		it("above and below keeps it there, and `collisionAvoidance` can send it beside the trigger", async () => {
			const size = { width: 40, height: 5 };
			const { listed } = await drawPlaced({ top: 2, rows: 6 }, size);
			expect(listed()?.[0]).toMatch(/^(top|bottom)$/);
			const beside = await drawPlaced(
				{ top: 2, rows: 3, positioner: { collisionAvoidance: { fallbackAxisSide: "end" } } },
				size,
			);
			expect(beside.listed()?.[0]).toBe("right");
		});

		it("for all of a list makes the popup as high as the room, and the list scrolls", async () => {
			const { boxOf, listed, act, mouse } = await drawPlaced({ rows: 30, hasList: true });
			expect(boxOf("popup")).toEqual([15, 5, 8, 11]);
			expect(listed()?.slice(0, 2)).toEqual(["bottom", "Plan 0"]);
			expect(listed()).toHaveLength(11);
			for (let i = 0; i < 5; i++) {
				await act(() => mouse.scroll(17, 9, "down"));
			}
			expect(listed()?.[0]).toBe("bottom");
			expect(listed()?.[1]).not.toBe("Plan 0");
		});
	});

	it.each([
		{ side: "bottom", align: "start", at: [14, 5] },
		{ side: "bottom", align: "end", at: [16, 5] },
		{ side: "inline-start", align: "start", at: [22, 4] },
		{ side: "inline-end", align: "start", at: [8, 4] },
	] as const)("mirrors $side and $align right to left", async ({ side, align, at }) => {
		const placed = await drawPlaced({ direction: "rtl", positioner: { side, align } });
		expect(placed.at()).toEqual(at);
	});

	it("puts it against another element with `anchor`", async () => {
		const { at } = await drawPlaced({ anchored: true, positioner: { align: "start" } });
		expect(at()).toEqual([2, 2]);
	});

	it("tells the trigger the popup's side while it is open, and none once it is closed", async () => {
		const { press, linesOf } = await drawPlaced({ positioner: { side: "top" } });
		expect(linesOf("says")).toEqual(["top"]);
		await press("Escape");
		expect(linesOf("says")).toEqual(["none"]);
	});

	it("leaves it where it is once the trigger is gone, also when the terminal is resized", async () => {
		const { setup, props, act, at } = await drawPlaced();
		props.hasTrigger = false;
		await act();
		expect(at()).toEqual([15, 5]);
		await act(() => setup.resize(50, 18));
		expect(at()).toEqual([15, 5]);
	});

	it("shows it though the trigger is gone before it was ever placed", async () => {
		const { props, click, listed } = await drawSelect(SelectPlaced, {
			root: {
				onOpenChange: (open: boolean) => queueMicrotask(() => (props.hasTrigger = !open)),
			},
		});
		await click("trigger");
		expect(listed()).toContain("Plan 1");
	});

	describe("again", () => {
		it("once its trigger gets another size", async () => {
			const { props, act, at } = await drawPlaced({ positioner: { align: "end" } });
			expect(at()).toEqual([14, 5]);
			props.width = 12;
			await act();
			expect(at()).toEqual([20, 5]);
		});

		it("once its trigger moves", async () => {
			const { props, act, at } = await drawPlaced();
			props.top = 7;
			await act();
			expect(at()).toEqual([15, 8]);
			props.left = 20;
			await act();
			expect(at()).toEqual([19, 8]);
		});

		it("once the page is scrolled", async () => {
			const { act, find, focus, press, boxOf } = await drawSelect(SelectScrolled, {
				modal: false,
			});
			await focus("trigger");
			await press("Enter");
			expect([boxOf("trigger")[1], boxOf("popup")[1]]).toEqual([3, 2]);
			await act(() => ((find("page") as ScrollBoxRenderable).scrollTop = 1));
			expect([boxOf("trigger")[1], boxOf("popup")[1]]).toEqual([2, 1]);
		});

		it("doesn't with `disableAnchorTracking`", async () => {
			const { props, act, at } = await drawPlaced({
				positioner: { align: "end", disableAnchorTracking: true },
			});
			props.width = 12;
			props.top = 7;
			await act();
			expect(at()).toEqual([14, 5]);
		});

		it("once the terminal is resized, and stays on the screen", async () => {
			const { setup, act, at, listed, boxOf } = await drawPlaced({
				positioner: { side: "right" },
			});
			expect(at()).toEqual([22, 3]);
			await act(() => setup.resize(26, 7));
			expect(listed()?.[0]).toBe("left");
			const [x, y, width, height] = boxOf("popup");
			expect([x, y]).toEqual([8, 3]);
			expect([x + width <= 26, y + height <= 7]).toEqual([true, true]);
		});

		it("on each opening, and shows nowhere else before", async () => {
			const { setup, props, act, press, click, screen } = await drawPlaced();
			await press("Escape");
			expect(screen().some((line) => line.includes("Plan"))).toBe(false);
			props.left = 2;
			props.top = 8;
			await act();
			const seenAt = new Set<string>();
			setup.renderer.on("frame", () => {
				for (const [row, line] of setup.captureCharFrame().split("\n").entries()) {
					if (line.includes("Plan 0")) {
						seenAt.add(`${line.indexOf("Plan 0")}, ${row}`);
					}
				}
			});
			await click("trigger");
			expect([...seenAt]).toEqual(["1, 10"]);
		});

		it("on an opening with more items than the last one had, and shows nowhere else before", async () => {
			const { setup, props, act, press, click } = await drawPlaced({
				top: 10,
				positioner: { side: "top" },
			});
			await press("Escape");
			props.rows = 5;
			await act();
			const seenAt = new Set<number>();
			setup.renderer.on("frame", () => {
				const row = setup
					.captureCharFrame()
					.split("\n")
					.findIndex((line) => line.includes("Plan 0"));
				if (row !== -1) {
					seenAt.add(row);
				}
			});
			await click("trigger");
			expect([...seenAt]).toEqual([5]);
		});
	});

	it("says whether the trigger is out of sight on a page that is scrolled", async () => {
		const { act, find, focus, press, linesOf } = await drawSelect(SelectScrolled, {});
		await focus("trigger");
		await press("Enter");
		expect(linesOf("place")).toEqual(["in sight"]);
		await press("Escape");
		await act(() => ((find("page") as ScrollBoxRenderable).scrollTop = 15));
		await press("Enter");
		expect(linesOf("place")).toEqual(["out of sight"]);
	});
});

describe("Select.Backdrop", () => {
	it("covers the whole screen, also once the terminal is resized", async () => {
		const { setup, act, click, boxOf } = await drawSelect(SelectApp, {
			backdrop: { backgroundColor: "blue" },
		});
		await click("trigger");
		expect(boxOf("backdrop")).toEqual([0, 0, 40, 20]);
		await act(() => setup.resize(60, 12));
		expect(boxOf("backdrop")).toEqual([0, 0, 60, 12]);
	});

	it("goes with the popup", async () => {
		const { click, press, find } = await drawSelect(SelectApp, { backdrop: {} });
		await click("trigger");
		await press("Escape");
		expect(find("backdrop")?.visible).toBe(false);
	});
});

describe("Select.Arrow", () => {
	it("is past the popup's edge that faces the trigger, along its middle", async () => {
		const below = await drawPlaced({ arrow: true, width: 7, positioner: { sideOffset: 1 } });
		const [x, y, width] = below.boxOf("popup");
		const [arrowX, arrowY] = below.boxOf("arrow");
		expect(arrowY).toBe(y - 1);
		expect(arrowX).toBeGreaterThanOrEqual(x + width / 2 - 1);
		expect(arrowX).toBeLessThanOrEqual(x + width / 2);
		expect(below.linesOf("arrow")).toEqual(["^"]);
	});

	it("says when `arrowPadding` keeps it from pointing at the trigger's middle", async () => {
		const { boxOf, linesOf } = await drawPlaced({
			arrow: true,
			left: 0,
			width: 1,
			positioner: { sideOffset: 1, arrowPadding: 2 },
		});
		expect(boxOf("arrow").slice(0, 2)).toEqual([2, 5]);
		expect(linesOf("arrow")).toEqual(["x"]);
	});

	it("is on the other edge once the popup turned", async () => {
		const { boxOf } = await drawPlaced({ arrow: true, top: 14, positioner: { sideOffset: 1 } });
		const [, y, , height] = boxOf("popup");
		expect(boxOf("arrow")[1]).toBe(y + height);
	});
});
