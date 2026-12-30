import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { ToastRootProps } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import { startLayout } from "../../kit/kit-slider.js";
import { later } from "../../kit/kit-time.js";
import {
	byId,
	classesOf,
	drag,
	drawDesktop,
	drawPhone,
	holdClock,
	letGo,
	settled,
	toasts,
} from "../../kit/kit-toast.js";

holdClock();

const moved = () => [
	byId("mail").style("--toast-swipe-movement-x"),
	byId("mail").style("--toast-swipe-movement-y"),
];
const swipeClasses = () => classesOf("mail").filter((name) => name.startsWith("ui-swip"));

describe("Swiping a toast away with a finger", () => {
	it("follows the finger along one axis, and goes past 40 pixels", async () => {
		const { add } = await drawPhone();
		await add("mail");
		expect(moved()).toEqual(["0px", "0px"]);
		await drag("mail title", [
			[2, 0],
			[30, 5],
			[62, 9],
		]);
		// It counts from the finger's first move.
		expect(moved()).toEqual(["60px", "0px"]);
		expect(byId("mail")).toHaveStyle({ transition: "none" });
		expect(swipeClasses()).toEqual(["ui-swiping", "ui-swipe-direction-right"]);
		startTransitions();
		await letGo("mail title");
		// It leaves from where the finger let go of it.
		expect([moved(), swipeClasses()]).toEqual([["60px", "0px"], ["ui-swipe-direction-right"]]);
		await fireEvent(byId("mail"), "transitionend");
		await later();
		expect(toasts()).toEqual([]);
	});

	it.each<{
		swipeDirection: ToastRootProps["swipeDirection"];
		to: [number, number];
		direction: string;
	}>([
		{ swipeDirection: undefined, to: [0, 60], direction: "down" },
		{ swipeDirection: "up", to: [0, -60], direction: "up" },
		{ swipeDirection: "left", to: [-60, 0], direction: "left" },
		{ swipeDirection: ["left", "right"], to: [60, 0], direction: "right" },
	])(
		"goes $direction with `swipeDirection` $swipeDirection",
		async ({ swipeDirection, to: [x, y], direction }) => {
			const { add } = await drawPhone({ cards: { root: { swipeDirection } } });
			await add("mail");
			await drag("mail title", [
				[Math.sign(x), Math.sign(y)],
				[x, y],
			]);
			expect(swipeClasses()).toContain(`ui-swipe-direction-${direction}`);
			await letGo("mail title");
			await later();
			expect(toasts()).toEqual([]);
		},
	);

	it.each([
		{
			how: "a short swipe",
			points: [
				[2, 0],
				[30, 0],
			],
			end: "touchend",
		},
		{
			how: "one that comes back",
			points: [
				[2, 0],
				[70, 0],
				[20, 0],
			],
			end: "touchend",
		},
		{
			how: "one that the page takes over",
			points: [
				[2, 0],
				[70, 0],
			],
			end: "touchcancel",
		},
		{
			how: "one in another direction",
			points: [
				[-2, 0],
				[-90, 0],
			],
			end: "touchend",
		},
	] as const)("goes back after $how", async ({ points, end }) => {
		const { add } = await drawPhone();
		await add("mail");
		await drag("mail title", points);
		await letGo("mail title", end);
		await later();
		expect([toasts(), moved(), swipeClasses()]).toEqual([["mail"], ["0px", "0px"], []]);
		expect(byId("mail").style("transition")).toBeUndefined();
	});

	it("starts afresh with a new finger, after one whose end Lynx never told", async () => {
		const { add } = await drawPhone();
		await add("mail");
		await drag("mail title", [
			[1, 0],
			[60, 0],
		]);
		await later(1);
		await drag("mail title", []);
		expect([moved(), swipeClasses()]).toEqual([["0px", "0px"], []]);
		await letGo("mail title");
		expect(toasts()).toEqual(["mail"]);
	});

	it("starts afresh as the app shows the toast again", async () => {
		const { add } = await drawPhone();
		await add("mail");
		await drag("mail title", [
			[2, 0],
			[80, 0],
		]);
		startTransitions();
		await letGo("mail title");
		await add("mail");
		expect([moved(), swipeClasses()]).toEqual([["0px", "0px"], []]);
	});

	it.each(["mail action", "mail close", "mail reply", "mail send"])(
		"leaves a finger on the %s to that",
		async (id) => {
			const { add } = await drawPhone({ cards: { hasReply: true } });
			await add("mail", { actionProps: { children: "Undo" } });
			await drag(id, [
				[2, 0],
				[80, 0],
			]);
			expect([moved(), swipeClasses()]).toEqual([["0px", "0px"], []]);
			await letGo(id);
			await later();
			expect(toasts()).toEqual(["mail"]);
		},
	);

	it("leaves a finger on a slider in it to that, whichever way it goes", async () => {
		const { add, log } = await drawPhone({ cards: { hasVolume: true } });
		startLayout();
		await add("mail");
		await drag("control", [
			[2, 0],
			[100, 0],
			[100, 90],
		]);
		expect([moved(), swipeClasses()]).toEqual([["0px", "0px"], []]);
		await letGo("control");
		await later();
		expect([log.at(-1), toasts()]).toEqual(["done 50 drag", ["mail"]]);
	});

	it("leaves a tap to the app's own handler on the toast, though the finger trembles", async () => {
		const taps: string[] = [];
		const { add } = await drawPhone({ cards: { root: { ontap: () => void taps.push("tap") } } });
		await add("mail");
		await drag("mail title", [[1, 1]]);
		expect(swipeClasses()).toEqual([]);
		await letGo("mail title");
		await fireEvent(byId("mail title"), "tap");
		expect([taps, swipeClasses(), toasts()]).toEqual([["tap"], [], ["mail"]]);
	});

	it("tells the app of the swipe in the toast's state", async () => {
		const seen: string[] = [];
		const { add } = await drawPhone({
			cards: {
				root: {
					class: ({ swiping, swipeDirection }) => {
						seen.push(`${swiping} ${swipeDirection}`);
						return "card";
					},
				},
			},
		});
		await add("mail");
		await drag("mail title", [
			[2, 0],
			[80, 0],
		]);
		await settled();
		expect([seen[0], seen.at(-1)]).toEqual(["false undefined", "true right"]);
	});
});

describe("Swiping a toast away with a desktop's mouse", () => {
	it("follows a held button, also off the toast, and goes once that is let go", async () => {
		const { add, desktop } = await drawDesktop();
		await add("mail");
		await desktop.hold(byId("mail title"), { x: 100, y: 700 });
		await desktop.drag(byId("mail title"), { x: 101, y: 700 });
		await desktop.drag(byId("send"), { x: 171, y: 700 });
		expect([moved(), swipeClasses()]).toEqual([
			["70px", "0px"],
			["ui-swiping", "ui-swipe-direction-right"],
		]);
		await desktop.release(byId("send"));
		await later();
		expect(toasts()).toEqual([]);
	});

	it("goes back after a short way, and follows the mouse no longer", async () => {
		const { add, desktop } = await drawDesktop();
		await add("mail");
		await desktop.hold(byId("mail title"), { x: 100, y: 700 });
		await desktop.drag(byId("mail title"), { x: 101, y: 700 });
		await desktop.drag(byId("mail title"), { x: 120, y: 700 });
		await desktop.release(byId("mail title"));
		await fireEvent(byId("mail title"), "mousemove", { pageX: 180, pageY: 700 });
		expect([toasts(), moved(), swipeClasses()]).toEqual([["mail"], ["0px", "0px"], []]);
	});

	it("leaves another button, and one on a control in it, alone", async () => {
		const { add, desktop } = await drawDesktop({ cards: { hasReply: true } });
		await add("mail");
		await fireEvent(byId("mail title"), "mousedown", { button: 2, buttons: 2 });
		await fireEvent(byId("mail title"), "mousemove", { buttons: 2, pageX: 300, pageY: 700 });
		expect(swipeClasses()).toEqual([]);
		await fireEvent(byId("mail title"), "mouseup", { button: 2 });
		await desktop.hold(byId("mail send"), { x: 100, y: 700 });
		await desktop.drag(byId("mail title"), { x: 200, y: 700 });
		expect(swipeClasses()).toEqual([]);
	});

	it("leaves a slider in it the button that is held on that", async () => {
		const { add, desktop, log } = await drawDesktop({ cards: { hasVolume: true } });
		startLayout();
		await add("mail");
		await desktop.hold(byId("control"), { x: 140, y: 100 });
		await desktop.drag(byId("page"), { x: 240, y: 100 });
		expect([moved(), swipeClasses()]).toEqual([["0px", "0px"], []]);
		await desktop.release(byId("page"), { x: 240, y: 100 });
		expect([log.at(-1), toasts()]).toEqual(["done 70 drag", ["mail"]]);
	});
});
