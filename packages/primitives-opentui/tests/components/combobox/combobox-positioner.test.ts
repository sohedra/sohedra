import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const LINES = Array.from({ length: 30 }, (_, index) => `Line ${index}`);

/** The combobox, opened by a key, and where its popup is. */
async function drawOpen(props: AppProps = {}) {
	const combobox = await drawCombobox(props);
	await combobox.focus(props.inside ? "trigger" : "input");
	await combobox.press("Down");
	return { ...combobox, at: () => combobox.boxOf("popup").slice(0, 2) };
}

describe("Combobox.Positioner", () => {
	it("puts the popup below the group of the input, aligned as `align` says", async () => {
		const { at, boxOf } = await drawOpen();
		expect(boxOf("group")).toEqual([0, 1, 30, 1]);
		expect(at()).toEqual([0, 2]);
		const ended = await drawOpen({ positioner: { align: "end" } });
		const [x, , width] = ended.boxOf("popup");
		expect(x + width).toBe(30);
	});

	it("puts it against the input without a group, and against the trigger with the input in it", async () => {
		const beside = await drawOpen({ grouped: false, positioner: { side: "right" } });
		expect(beside.at()[0]).toBe(12);
		const inside = await drawOpen({ inside: true, positioner: { side: "right" } });
		const [x, , width] = inside.boxOf("trigger");
		expect(inside.at()[0]).toBe(x + width);
	});

	it("moves it by `sideOffset` and `alignOffset`", async () => {
		const { at } = await drawOpen({ positioner: { sideOffset: 2, alignOffset: 3 } });
		expect(at()).toEqual([3, 4]);
	});

	it("turns it above without room below", async () => {
		const { at, boxOf } = await drawOpen({ top: 15 });
		expect(at()[1]! + boxOf("popup")[3]).toBe(boxOf("group")[1]);
	});

	it("leaves it above or below without room on either side, not beside the input", async () => {
		const combobox = await drawCombobox({ grouped: false }, { height: 5 });
		await combobox.focus("input");
		await combobox.press("Down");
		expect(combobox.boxOf("popup")[0]).toBeLessThan(12);
	});

	it("keeps it above while typing makes the list short enough for below", async () => {
		const { type, boxOf, names } = await drawOpen({ top: 15 });
		const [, y] = boxOf("group");
		const bottom = () => boxOf("popup")[1] + boxOf("popup")[3];
		expect(bottom()).toBe(y);
		await type("ban");
		expect(names()).toEqual(["Banana"]);
		expect(bottom()).toBe(y);
	});

	it("keeps it as high as the room, with the input and the message in sight", async () => {
		const { boxOf, listed, type } = await drawOpen({
			inside: true,
			items: LINES,
			top: 2,
			popupButton: true,
			popup: { width: 20 },
		});
		const [, y, , height] = boxOf("popup");
		expect(y + height).toBeLessThanOrEqual(20);
		expect(boxOf("input")[1]).toBe(y + 1);
		expect(listed()!.at(-1)).toBe("Add one");
		await type("zz");
		expect(listed()).toEqual(["zz", "Nothing", "Add one"]);
	});

	it("goes to the input as the app takes the group around that away", async () => {
		const { props, act, focus, press, at } = await drawOpen();
		props.grouped = false;
		await act();
		await focus("input");
		await press("Escape");
		await press("Down");
		expect(at()).toEqual([0, 2]);
	});

	it("goes with the input as that moves", async () => {
		const { props, act, at } = await drawOpen();
		props.top = 4;
		await act();
		expect(at()).toEqual([0, 6]);
	});
});

describe("Combobox.Backdrop", () => {
	it("covers the whole screen while the popup is open", async () => {
		const { boxOf, press, find } = await drawOpen({
			backdrop: {},
			portal: { keepMounted: true },
		});
		expect(boxOf("backdrop")).toEqual([0, 0, 40, 20]);
		await press("Escape");
		expect(find("backdrop")!.visible).toBe(false);
	});
});

describe("Combobox.Arrow", () => {
	it("is past the popup's edge that faces the input", async () => {
		const { boxOf, linesOf } = await drawOpen({
			arrow: true,
			popup: { border: false },
			positioner: { sideOffset: 1 },
		});
		expect(boxOf("arrow")[1]).toBe(boxOf("popup")[1] - 1);
		expect(linesOf("arrow")).toEqual(["^"]);
	});
});
