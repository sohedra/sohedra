import type { LynxElement } from "@sohedra/svelte-lynx";
import { fireEvent, hostApp, render, type Box } from "@sohedra/svelte-lynx/testing";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { Toast, type ToastPositionerProps } from "../../../src/index.js";
import { later } from "../../kit/kit-time.js";
import { byId, classesOf, drag, holdClock, letGo } from "../../kit/kit-toast.js";
import ToastAnchored from "./fixtures/toast-anchored.svelte";

holdClock();

const PAGE = { left: 0, top: 0, width: 390, height: 844 };
const TOAST = { left: 0, top: 0, width: 80, height: 30 };

/** Shows a toast at the button, on a page of 390 by 844, in a viewport 24 to the right and 200 down. */
async function place(
	own: Partial<ToastPositionerProps> = {},
	positioner: Partial<ToastPositionerProps> = {},
	copy: Box = { left: 60, top: 300, width: 100, height: 40 },
) {
	const manager = Toast.createToastManager();
	let button: LynxElement | null = null;
	const page = await render(ToastAnchored, {
		props: { manager, positioner, onButton: (element: LynxElement) => (button = element) },
	});
	const boxes = new Map([
		[byId("copy"), copy],
		[byId("page"), PAGE],
		[byId("viewport"), { left: 24, top: 200, width: 0, height: 0 }],
	]);
	hostApp.answer("boundingClientRect", (_, element) => boxes.get(element) ?? TOAST);
	await fireEvent.layout(byId("page"), PAGE);
	manager.add({ title: "Copied", positionerProps: { anchor: button, ...own } });
	flushSync();
	await later(1);
	await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
	await fireEvent.layout(byId("positioner"), TOAST);
	await later();
	/** The button is elsewhere now. */
	const moveButton = async (box: Box) => {
		boxes.set(byId("copy"), box);
		await fireEvent.layout(byId("copy"), box);
		await later();
	};
	return { moveButton, ...page };
}
/** Where the toast is on the screen: its place counts from the viewport's. */
const corner = () => [
	Number.parseFloat(byId("positioner").style("left")!) + 24,
	Number.parseFloat(byId("positioner").style("top")!) + 200,
];

describe("Toast.Positioner", () => {
	it("puts the toast above its anchor, in its middle, and shows it only then", async () => {
		await place();
		expect(corner()).toEqual([70, 270]);
		expect(byId("positioner").style("opacity")).toBe("1");
		expect(classesOf("positioner")).toEqual(["ui-side-top", "ui-align-center"]);
	});

	it.each([
		{ who: "toast", part: {}, at: [60, 348] },
		{ who: "part, over the toast", part: { align: "end", sideOffset: 0 }, at: [80, 340] },
	] as const)("puts it where the $who says", async ({ part, at }) => {
		await place({ side: "bottom", align: "start", sideOffset: 8 }, part);
		expect(corner()).toEqual(at);
	});

	it("is placed nowhere by a part that takes its anchor away", async () => {
		await place({}, { anchor: null });
		expect(byId("positioner").style("opacity")).toBe("0");
	});

	it("puts it on the other side of an anchor at the page's edge", async () => {
		await place({}, {}, { left: 60, top: 10, width: 100, height: 40 });
		expect(corner()).toEqual([70, 50]);
		expect(classesOf("arrow")).toContain("ui-side-bottom");
	});

	it.each([
		{ disableAnchorTracking: false, at: [170, 370] },
		{ disableAnchorTracking: true, at: [70, 270] },
	])(
		"follows its anchor, unless the app says no: $disableAnchorTracking",
		async ({ disableAnchorTracking, at }) => {
			const { moveButton } = await place({ disableAnchorTracking });
			await moveButton({ left: 160, top: 400, width: 100, height: 40 });
			expect(corner()).toEqual(at);
		},
	);

	it("says when its anchor is out of sight", async () => {
		const { moveButton } = await place();
		await moveButton({ left: 60, top: -100, width: 100, height: 40 });
		expect(classesOf("positioner")).toContain("ui-anchor-hidden");
	});

	it("points at its anchor with the arrow", async () => {
		await place();
		expect(byId("arrow")).toHaveStyle({ left: "34px", bottom: "-6px" });
		expect(classesOf("arrow")).toEqual(["ui-side-top", "ui-align-center"]);
	});

	it("lets no finger swipe it away from there", async () => {
		await place();
		await drag("title", [
			[2, 0],
			[90, 0],
		]);
		expect(classesOf("toast").join()).not.toContain("ui-swip");
		await letGo("title");
		expect(byId("title").text).toBe("Copied");
	});
});
