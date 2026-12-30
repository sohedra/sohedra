import { fireEvent, hostApp, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	corner,
	drawPhone,
	goBack,
	PAGE,
	place,
	POPUP,
	tap,
	TRIGGER,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const sideOf = (id: string) => classesOf(id).filter((name) => /^ui-(side|align)/.test(name));

describe("Popover.Positioner", () => {
	it("puts the popup below the trigger, in its middle", async () => {
		await place();
		expect(corner()).toEqual(["80px", "348px"]);
		for (const id of ["positioner", "popup", "arrow"]) {
			expect(sideOf(id)).toEqual(["ui-side-bottom", "ui-align-center"]);
		}
	});

	it.each([
		{ side: "bottom", align: "start", at: ["100px", "348px"] },
		{ side: "bottom", align: "end", at: ["60px", "348px"] },
		{ side: "top", align: "center", at: ["80px", "180px"] },
	] as const)("puts it at the $side, at the $align", async ({ side, align, at }) => {
		await place({ positioner: { side, align } });
		expect(corner()).toEqual(at);
	});

	it("puts it below a trigger that leaves no room at the side it is asked to", async () => {
		await place({ positioner: { side: "right" } });
		expect(sideOf("positioner")).toContain("ui-side-bottom");
	});

	it.each([
		{ direction: "ltr", side: "inline-end", at: ["110px", "300px"] },
		{ direction: "rtl", side: "inline-start", at: ["110px", "300px"] },
	] as const)("puts it at the $side from $direction", async ({ direction, side, at }) => {
		await place(
			{ direction, positioner: { side, align: "start" } },
			{ trigger: { ...TRIGGER, left: 50, width: 60 } },
		);
		expect(corner()).toEqual(at);
		expect(sideOf("popup")).toContain(`ui-side-${side}`);
	});

	it("swaps start and end from right to left", async () => {
		await place({ direction: "rtl", positioner: { align: "start" } });
		expect(corner()).toEqual(["60px", "348px"]);
	});

	it("moves it by the offsets, which may be functions", async () => {
		await place({
			positioner: {
				align: "start",
				sideOffset: ({ anchor }) => anchor.height / 6,
				alignOffset: 20,
			},
		});
		expect(corner()).toEqual(["120px", "356px"]);
	});

	it("puts it above a trigger low on the page, and leaves it below when told so", async () => {
		const low = { trigger: { ...TRIGGER, top: 760 } };
		const { rerender } = await place({}, low);
		expect(corner()).toEqual(["80px", "640px"]);
		expect(sideOf("arrow")).toContain("ui-side-top");
		await rerender({ positioner: { collisionAvoidance: { side: "none", align: "none" } } });
		await later();
		expect(corner()).toEqual(["80px", "808px"]);
	});

	it.each([
		{ collisionPadding: undefined, left: "5px" },
		{ collisionPadding: 16, left: "16px" },
	])("keeps it $left from the page's edge", async ({ collisionPadding, left }) => {
		await place(
			{ positioner: { collisionPadding } },
			{ trigger: { ...TRIGGER, left: 0, width: 40 } },
		);
		expect(corner()).toEqual([left, "348px"]);
	});

	it("counts from where the page is on the screen, below a bar of the app's", async () => {
		await drawPhone();
		const boxes = new Map([
			[byId("page"), { ...PAGE, top: 90 }],
			[byId("trigger"), { ...TRIGGER, top: 760 }],
		]);
		hostApp.answer("boundingClientRect", (_, element) => boxes.get(element) ?? POPUP);
		await fireEvent.layout(byId("page"), PAGE);
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), POPUP);
		// The page ends at 934, so there is room below.
		expect(corner()).toEqual(["80px", "808px"]);
	});

	it("puts it above a trigger that the open keyboard leaves no room below", async () => {
		await place({ hasField: true }, { trigger: { ...TRIGGER, top: 400 } });
		expect(sideOf("popup")).toContain("ui-side-bottom");
		await hostApp.sendEvent("keyboardstatuschanged", "on", 336);
		await later();
		expect(corner()).toEqual(["80px", "280px"]);
		await hostApp.sendEvent("keyboardstatuschanged", "off", 0);
		await later();
		expect(corner()).toEqual(["80px", "448px"]);
	});

	it("puts it at another element of the app's, and follows that", async () => {
		const { api, rerender } = await place();
		await rerender({ positioner: { align: "start", anchor: api.save } });
		await later();
		expect(corner()).toEqual(["20px", "540px"]);
		await fireEvent.layout(byId("save"), { left: 20, top: 100, width: 100, height: 40 });
		await later();
		expect(corner()).toEqual(["20px", "140px"]);
	});

	it("follows its trigger as that moves, unless the app says no", async () => {
		const { rerender } = await place();
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 200 });
		await later();
		expect(corner()).toEqual(["80px", "248px"]);
		await rerender({ positioner: { disableAnchorTracking: true } });
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 100 });
		await later();
		expect(corner()).toEqual(["80px", "248px"]);
	});

	it("follows its trigger as the page scrolls, and says when that is out of sight", async () => {
		await place({ positioner: { sticky: true } });
		const scrolledBy = (y: number) => {
			const boxes = new Map([
				[byId("page"), PAGE],
				[byId("trigger"), { ...TRIGGER, top: TRIGGER.top - y }],
			]);
			hostApp.answer("boundingClientRect", (_, element) => boxes.get(element) ?? POPUP);
			return userEvent.scrollTo(byId("page"), { y });
		};
		await scrolledBy(200);
		await later();
		expect(corner()).toEqual(["80px", "148px"]);
		expect(classesOf("positioner")).not.toContain("ui-anchor-hidden");
		await scrolledBy(400);
		await later();
		expect(classesOf("positioner")).toContain("ui-anchor-hidden");
	});

	it("is measured again for a new size of its content, not for its new place", async () => {
		await place({}, { trigger: { ...TRIGGER, top: 700 } });
		const measured = vi.fn(() => POPUP);
		hostApp.answer("boundingClientRect", measured);
		await fireEvent.layout(byId("positioner"), { ...POPUP, left: 80, top: 580 });
		await later();
		expect(measured).not.toHaveBeenCalled();
		await fireEvent.layout(byId("positioner"), { ...POPUP, height: 160 });
		expect(measured).toHaveBeenCalled();
	});

	it("shows it with the backdrop once it is placed, also when it was kept from before", async () => {
		await drawPhone({ hasBackdrop: true, keepMounted: true });
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("trigger"), TRIGGER);
		const opacity = () => ["backdrop", "positioner"].map((id) => byId(id).style("opacity"));
		await tap("trigger");
		expect(opacity()).toEqual(["0", "0"]);
		await fireEvent.layout(byId("positioner"), POPUP);
		expect(opacity()).toEqual([undefined, "1"]);
		await goBack();
		await later();
		// Lynx has no box of it to tell of yet.
		hostApp.answer("boundingClientRect", () => {
			throw new Error("not laid out");
		});
		await tap("trigger");
		expect(opacity()).toEqual(["0", "0"]);
	});

	it("tells its styles the room for it and the size of its trigger", async () => {
		await place();
		const positioner = byId("positioner");
		const names = ["--anchor-width", "--anchor-height", "--available-width", "--available-height"];
		expect(names.map((name) => positioner.style(name))).toEqual([
			"160px",
			"48px",
			"380px",
			"491px",
		]);
	});

	it("takes no tap while it animates out", async () => {
		const { log } = await place();
		startTransitions();
		await goBack();
		await expect(tap("copy")).rejects.toThrow("takes no touches");
		expect(log).not.toContain("copy");
	});
});

describe("Popover.Arrow", () => {
	it.each([
		{ side: "bottom", trigger: TRIGGER, edge: "top", along: "left", at: "94px" },
		{ side: "top", trigger: TRIGGER, edge: "bottom", along: "left", at: "94px" },
		{
			side: "right",
			trigger: { ...TRIGGER, left: 10, width: 60 },
			edge: "left",
			along: "top",
			at: "54px",
		},
		{
			side: "left",
			trigger: { ...TRIGGER, left: 300, width: 60 },
			edge: "right",
			along: "top",
			at: "54px",
		},
	] as const)(
		"sits half out of the edge that faces a trigger, at the $side",
		async ({ side, trigger, edge, along, at }) => {
			await place({ positioner: { side } }, { trigger });
			expect(byId("arrow")).toHaveStyle({ position: "absolute", [edge]: "-6px", [along]: at });
			const sides = ["left", "right", "top", "bottom"];
			expect(sides.filter((each) => byId("arrow").style(each) !== undefined)).toHaveLength(2);
		},
	);

	it("points at a trigger near the page's edge, as far as `arrowPadding` lets it", async () => {
		const { rerender } = await place({}, { trigger: { ...TRIGGER, left: 0, width: 40 } });
		expect([byId("arrow").style("left"), classesOf("arrow").includes("ui-uncentered")]).toEqual([
			"9px",
			false,
		]);
		await rerender({ positioner: { arrowPadding: 20 } });
		await later();
		expect([byId("arrow").style("left"), classesOf("arrow").includes("ui-uncentered")]).toEqual([
			"20px",
			true,
		]);
	});

	it.each([
		{ platform: "Android", left: "88px", why: "follows a new size" },
		{ platform: "iOS", left: "94px", why: "stays where it is, as that tells of its turned box" },
	] as const)("$why on $platform", async ({ platform, left }) => {
		await place({}, {}, platform);
		await fireEvent.layout(byId("arrow"), { left: 94, top: -6, width: 24, height: 24 });
		await later();
		expect(byId("arrow").style("left")).toBe(left);
	});
});
