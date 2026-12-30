import { fireEvent, hostApp, userEvent, type Box } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawOwned,
	drawPhone,
	goBack,
	isShown,
	tap,
	type SelectPageProps,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const PAGE = { left: 0, top: 0, width: 390, height: 844 };
const TRIGGER = { left: 100, top: 300, width: 160, height: 48 };
const POPUP = { left: 0, top: 0, width: 200, height: 120 };

/** Opens the select on a page of 390 by 844, with its trigger and its popup laid out. */
async function place(
	{ positioner, ...props }: SelectPageProps = {},
	{ trigger = TRIGGER, popup = POPUP }: { trigger?: Box; popup?: Box } = {},
) {
	const drawn = await drawPhone({ ...props, positioner: { align: "center", ...positioner } });
	await fireEvent.layout(byId("page"), PAGE);
	await fireEvent.layout(byId("trigger"), trigger);
	await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
	await tap("trigger");
	await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
	await fireEvent.layout(byId("positioner"), popup);
	return drawn;
}
/** Where the popup's top left corner is. */
const corner = () => [byId("positioner").style("left"), byId("positioner").style("top")];
const sideClasses = (id: string) =>
	classesOf(id).filter((name) => /^ui-(popup-)?(side|align)/.test(name));

describe("Select.Positioner", () => {
	it("puts the popup below the trigger, in its middle", async () => {
		await place();
		expect(corner()).toEqual(["80px", "348px"]);
		expect(sideClasses("positioner")).toEqual(["ui-side-bottom", "ui-align-center"]);
	});

	it.each([
		{ side: "bottom", align: "start", at: ["100px", "348px"] },
		{ side: "bottom", align: "end", at: ["60px", "348px"] },
		{ side: "top", align: "start", at: ["100px", "180px"] },
	] as const)("puts it at the $side, at the $align", async ({ side, align, at }) => {
		await place({ positioner: { side, align } });
		expect(corner()).toEqual(at);
	});

	it.each([
		{ side: "right", trigger: { ...TRIGGER, left: 10, width: 100 }, at: ["110px", "264px"] },
		{ side: "left", trigger: { ...TRIGGER, left: 260, width: 100 }, at: ["60px", "264px"] },
	] as const)("puts it at the $side of the trigger", async ({ side, trigger, at }) => {
		await place({ positioner: { side } }, { trigger });
		expect(corner()).toEqual(at);
	});

	it("moves it by the offsets", async () => {
		await place({ positioner: { align: "start", sideOffset: 8, alignOffset: 12 } });
		expect(corner()).toEqual(["112px", "356px"]);
	});

	it("moves it by offsets that functions give from the sizes", async () => {
		await place({
			positioner: {
				align: "start",
				sideOffset: ({ anchor }) => anchor.height / 2,
				alignOffset: ({ positioner }) => positioner.width / 10,
			},
		});
		expect(corner()).toEqual(["120px", "372px"]);
	});

	it("puts it above a trigger low on the page, and tells the offsets so", async () => {
		const sides: string[] = [];
		await place(
			{
				positioner: {
					sideOffset: ({ side, align }) => {
						sides.push(`${side} ${align}`);
						return 8;
					},
				},
			},
			{ trigger: { ...TRIGGER, top: 760 } },
		);
		expect(corner()).toEqual(["80px", "632px"]);
		expect(sides.at(-1)).toBe("top center");
		expect(sideClasses("popup")).toEqual(["ui-side-top", "ui-align-center"]);
	});

	it.each([
		{ padding: undefined, left: "5px" },
		{ padding: 20, left: "20px" },
	])("keeps it away from the page's edge by $padding", async ({ padding, left }) => {
		await place(
			{ positioner: { collisionPadding: padding } },
			{ trigger: { ...TRIGGER, left: 0, width: 60 } },
		);
		expect(corner()[0]).toBe(left);
	});

	it("leaves a popup below or above that fits in neither", async () => {
		await place(
			{},
			{ trigger: { ...TRIGGER, left: 10, width: 60 }, popup: { ...POPUP, height: 700 } },
		);
		expect(classesOf("positioner").join(" ")).toMatch(/ui-side-(bottom|top)/);
	});

	it("puts such a popup beside the trigger with `collisionAvoidance`", async () => {
		await place(
			{ positioner: { collisionAvoidance: { fallbackAxisSide: "end" } } },
			{ trigger: { ...TRIGGER, left: 10, width: 60 }, popup: { ...POPUP, height: 700 } },
		);
		expect(classesOf("positioner")).toContain("ui-side-right");
		expect(corner()[0]).toBe("70px");
	});

	it("mirrors the start and the inline sides where the text runs from right to left", async () => {
		const { rerender } = await place({ direction: "rtl", positioner: { align: "start" } });
		// The trigger's right edge is its start.
		expect(corner()).toEqual(["60px", "348px"]);
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, left: 260, width: 100 });
		await rerender({ positioner: { side: "inline-end" } });
		expect(corner()[0]).toBe("60px");
	});

	it("tells an offset of the inline side that a popup without room went to", async () => {
		const sides: string[] = [];
		await place(
			{
				direction: "rtl",
				positioner: {
					side: "inline-end",
					sideOffset: ({ side }) => {
						sides.push(side);
						return 0;
					},
				},
			},
			{ trigger: { ...TRIGGER, left: 10, width: 60 } },
		);
		// No room at the left, where the inline end is.
		expect(sides.at(-1)).toBe("inline-start");
		expect(corner()[0]).toBe("70px");
	});

	it("goes by another element than the trigger with `anchor`", async () => {
		const { api, rerender } = await place();
		await rerender({ positioner: { align: "start", anchor: api.save } });
		expect(corner()).toEqual(["20px", "540px"]);
		expect(byId("positioner").style("--anchor-width")).toBe("100px");
	});

	it.each([
		{ sticky: false, left: "-41px" },
		{ sticky: true, left: "5px" },
	])(
		"follows its trigger off the page's edge, unless it is sticky: $sticky",
		async ({ sticky, left }) => {
			await place(
				{ positioner: { align: "start", sticky } },
				{ trigger: { ...TRIGGER, left: -90, width: 60 } },
			);
			expect(corner()[0]).toBe(left);
		},
	);

	it.each([
		{ arrowPadding: undefined, left: "5px" },
		{ arrowPadding: 20, left: "20px" },
	])("keeps the arrow away from its corners by $arrowPadding", async ({ arrowPadding, left }) => {
		await place(
			{ positioner: { align: "start", arrowPadding } },
			{ trigger: { ...TRIGGER, width: 10 } },
		);
		expect(byId("arrow").style("left")).toBe(left);
	});

	it("tells the styles the size of the trigger and the room it has", async () => {
		await place();
		const { style } = byId("positioner");
		const read = (name: string) => style.call(byId("positioner"), name);
		expect(read("--anchor-width")).toBe("160px");
		expect(read("--anchor-height")).toBe("48px");
		// From the trigger's end to the page's, less the padding.
		expect(read("--available-height")).toBe("491px");
	});

	it("tells them the trigger's size before it has its place, so that it is laid out as wide", async () => {
		await drawPhone();
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("trigger"), TRIGGER);
		await tap("trigger");
		expect(byId("positioner")).toHaveStyle({ opacity: "0", "--anchor-width": "160px" });
	});

	it("lets the popup be no higher than its room, and the list give way", async () => {
		await place();
		expect(byId("popup")).toHaveStyle({ "max-height": "var(--available-height)" });
		expect(byId("list")).toHaveStyle({ "flex-shrink": "1", "min-height": "0" });
	});
});

describe("Select.Positioner, as things move", () => {
	it("is hidden with the backdrop until it has its place, and both show at once", async () => {
		await drawPhone({ hasBackdrop: true });
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("trigger"), TRIGGER);
		await tap("trigger");
		expect(byId("positioner")).toHaveStyle({ opacity: "0" });
		expect(byId("backdrop")).toHaveStyle({ opacity: "0" });
		expect(byId("backdrop").attribute("event-through")).toBe(false);
		await fireEvent.layout(byId("positioner"), POPUP);
		expect(byId("positioner")).toHaveStyle({ opacity: "1" });
		expect(byId("backdrop").style("opacity")).toBeUndefined();
	});

	it("closes on a tap on a backdrop that isn't shown yet", async () => {
		const { log } = await drawPhone({ hasBackdrop: true, modal: false });
		await fireEvent.layout(byId("page"), PAGE);
		await tap("trigger");
		expect(byId("backdrop")).toHaveStyle({ opacity: "0" });
		await tap("backdrop");
		expect(log).toContain("close outside-press");
	});

	it("has its new place before it shows again", async () => {
		await place();
		await goBack();
		await later();
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 100 });
		await tap("trigger");
		expect(byId("positioner")).toHaveStyle({ opacity: "0" });
		await fireEvent.layout(byId("positioner"), POPUP);
		expect(byId("positioner")).toHaveStyle({ opacity: "1", top: "148px" });
	});

	it("follows a trigger that moves or grows", async () => {
		await place();
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 200, height: 60 });
		expect(corner()).toEqual(["80px", "260px"]);
	});

	it("ends at its trigger's last place though that moves while Lynx measures", async () => {
		await place();
		const [page, trigger] = [byId("page"), byId("trigger")];
		let top = 200;
		hostApp.answer("boundingClientRect", (_, element) => {
			if (element === page) return PAGE;
			if (element !== trigger) return POPUP;
			const box = { ...TRIGGER, top };
			if (top === 200) {
				top = 100;
				void fireEvent.layout(trigger, { ...TRIGGER, top });
			}
			return box;
		});
		await fireEvent.layout(trigger, { ...TRIGGER, top });
		expect(corner()).toEqual(["80px", "148px"]);
	});

	it("takes the taps on its own ground, which would press what is under it", async () => {
		await place({ modal: false });
		expect(byId("portal").attribute("event-through")).toBe(true);
		expect(byId("positioner").attribute("event-through")).toBe(false);
	});

	it("stays with `disableAnchorTracking`", async () => {
		await place({ positioner: { disableAnchorTracking: true } });
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 200 });
		expect(corner()).toEqual(["80px", "348px"]);
	});

	it("follows its trigger as the page scrolls, and says once that has left the page", async () => {
		await place();
		const [page, trigger] = [byId("page"), byId("trigger")];
		let top = 100;
		hostApp.answer("boundingClientRect", (_, element) => {
			if (element === page) return PAGE;
			return element === trigger ? { ...TRIGGER, top } : POPUP;
		});
		await userEvent.scrollTo(page, { y: 200 });
		expect(corner()).toEqual(["80px", "148px"]);
		expect(classesOf("positioner")).not.toContain("ui-anchor-hidden");
		top = -100;
		await userEvent.scrollTo(page, { y: 400 });
		expect(classesOf("positioner")).toContain("ui-anchor-hidden");
	});

	it("finds a new place when the page gets another size", async () => {
		await place({}, { trigger: { ...TRIGGER, top: 700 } });
		expect(corner()[1]).toBe("580px");
		await fireEvent.layout(byId("page"), { ...PAGE, height: 1200 });
		expect(corner()[1]).toBe("748px");
	});

	it("stays above the on-screen keyboard, and goes back once that has closed", async () => {
		await place({}, { trigger: { ...TRIGGER, top: 500 } });
		expect(corner()[1]).toBe("548px");
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300, 0);
		expect(corner()[1]).toBe("380px");
		await hostApp.sendEvent("keyboardstatuschanged", "off", 0, 0);
		expect(corner()[1]).toBe("548px");
	});

	it("keeps its place while it animates out", async () => {
		const { api } = await drawOwned({
			onOpenChange: (_open, details) => details.preventUnmountOnClose(),
		});
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("trigger"), TRIGGER);
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), POPUP);
		const before = corner();
		await goBack();
		await later();
		expect(isShown("popup")).toBe(true);
		expect(corner()).toEqual(before);
		api.root.unmount();
		await later();
	});

	it("measures nothing once it is closed", async () => {
		await place();
		await goBack();
		await later();
		const measure = vi.fn();
		hostApp.answer("boundingClientRect", measure);
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 200 });
		expect(measure).not.toHaveBeenCalled();
	});
});

describe("Select's sides on its other parts", () => {
	it("are on the trigger while the popup is open, and gone after", async () => {
		await place({}, { trigger: { ...TRIGGER, top: 760 } });
		expect(sideClasses("trigger")).toEqual(["ui-popup-side-top"]);
		await goBack();
		await later();
		expect(sideClasses("trigger")).toEqual([]);
	});

	it.each([
		{ side: "bottom", trigger: TRIGGER, edge: "top" },
		{ side: "top", trigger: TRIGGER, edge: "bottom" },
		{ side: "right", trigger: { ...TRIGGER, left: 10, width: 100 }, edge: "left" },
		{ side: "left", trigger: { ...TRIGGER, left: 260, width: 100 }, edge: "right" },
	] as const)("put the arrow on the edge that faces the trigger, $side", async (props) => {
		const { side, trigger, edge } = props;
		await place({ positioner: { side } }, { trigger });
		expect(byId("arrow")).toHaveStyle({ position: "absolute", [edge]: "-6px" });
		expect(classesOf("arrow")).toContain(`ui-side-${side}`);
		expect(classesOf("arrow")).not.toContain("ui-uncentered");
	});

	it("put the arrow in the trigger's middle, and say when it can't be there", async () => {
		await place();
		// The middle of the popup, less half the arrow.
		expect(byId("arrow")).toHaveStyle({ left: "94px" });
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, left: 0, width: 8 });
		expect(classesOf("arrow")).toContain("ui-uncentered");
	});
});
