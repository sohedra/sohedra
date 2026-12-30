import { fireEvent, hostApp, userEvent, type Box } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	type MenuPageProps,
	popups,
	tap,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppSubmenu } from "./fixtures/menu-entries.svelte";
import { FILE } from "./fixtures/menu-page.svelte";

holdTimers();

const PAGE = { left: 0, top: 0, width: 390, height: 844 };
const TRIGGER = { left: 100, top: 300, width: 160, height: 48 };
const POPUP = { left: 0, top: 0, width: 200, height: 120 };

/** Opens the menu on a page of 390 by 844, with its trigger and its popup laid out. */
async function place(
	props: MenuPageProps = {},
	{ trigger = TRIGGER, popup = POPUP }: { trigger?: Box; popup?: Box } = {},
) {
	const drawn = await drawPhone({
		...props,
		positioner: { align: undefined, ...props.positioner },
	});
	await fireEvent.layout(byId("page"), PAGE);
	await fireEvent.layout(byId("trigger"), trigger);
	await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
	await tap("trigger");
	await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
	await fireEvent.layout(byId("positioner"), popup);
	return drawn;
}
/** Where the popup's top left corner is. */
const corner = (id = "positioner") => [byId(id).style("left"), byId(id).style("top")];
const sideOf = (id: string) => classesOf(id).filter((name) => /^ui-(side|align)/.test(name));

/** Opens the submenu "Recent" at `trigger`, with 160 by 100 in it. */
async function placeSubmenu(
	trigger: Box,
	submenu: Partial<AppSubmenu> = {},
	direction?: "ltr" | "rtl",
) {
	const recent: AppSubmenu = { kind: "submenu", name: "Recent", entries: FILE, ...submenu };
	await place({ entries: [recent], direction });
	await fireEvent.layout(byId("Recent"), trigger);
	await tap("Recent");
	await fireEvent.layout(byId("Recent positioner"), { left: 0, top: 0, width: 160, height: 100 });
}

describe("Menu.Positioner", () => {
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
		{ side: "top", align: "start", at: ["100px", "180px"] },
	] as const)("puts it at the $side, at the $align", async ({ side, align, at }) => {
		await place({ positioner: { side, align } });
		expect(corner()).toEqual(at);
	});

	it("moves it by the offsets, which may be functions", async () => {
		await place({
			positioner: {
				align: "start",
				sideOffset: 8,
				alignOffset: ({ positioner }) => positioner.width / 10,
			},
		});
		expect(corner()).toEqual(["120px", "356px"]);
	});

	it("puts it above a trigger low on the page", async () => {
		await place({}, { trigger: { ...TRIGGER, top: 760 } });
		expect(corner()).toEqual(["80px", "640px"]);
		expect(sideOf("positioner")).toContain("ui-side-top");
	});

	it("leaves it below with `collisionAvoidance` off", async () => {
		await place(
			{ positioner: { collisionAvoidance: { side: "none", align: "none" } } },
			{ trigger: { ...TRIGGER, top: 760 } },
		);
		expect(sideOf("positioner")).toContain("ui-side-bottom");
	});

	it("keeps it in the page beside the trigger at its edge", async () => {
		await place({}, { trigger: { ...TRIGGER, left: 0, width: 40 } });
		expect(corner()).toEqual(["5px", "348px"]);
	});

	it("puts it at another element of the app's", async () => {
		const { api, rerender } = await place();
		await rerender({ positioner: { align: "start", anchor: api.save } });
		await fireEvent.layout(byId("positioner"), POPUP);
		await vi.waitFor(() => expect(corner()).toEqual(["20px", "540px"]));
	});

	it("puts it at another element without a trigger, and gives the focus back to what opened it", async () => {
		const { api, desktop, rerender } = await drawDesktop();
		await rerender({ hasTrigger: false });
		await desktop.focus(byId("save"));
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
		await rerender({ open: true, positioner: { align: "start", anchor: api.save } });
		await fireEvent.layout(byId("positioner"), POPUP);
		await later();
		expect([corner(), desktop.focused]).toEqual([["20px", "540px"], "popup"]);
		await desktop.press("Escape");
		await later();
		expect([popups(), desktop.focused]).toEqual([[], "save"]);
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
		// Lynx hasn't measured it anew yet.
		hostApp.answer("boundingClientRect", () => new Promise(() => {}));
		await tap("trigger");
		expect(opacity()).toEqual(["0", "0"]);
	});

	it("follows its trigger as that moves", async () => {
		await place();
		await fireEvent.layout(byId("trigger"), { ...TRIGGER, top: 200 });
		await later();
		expect(corner()).toEqual(["80px", "248px"]);
	});

	it("tells its styles the room for it and the size of its trigger", async () => {
		await place();
		expect(byId("positioner").style("--anchor-width")).toBe("160px");
		expect(byId("positioner").style("--anchor-height")).toBe("48px");
		expect(byId("positioner").style("--available-height")).toBe("491px");
		expect(byId("positioner").style("--available-width")).toBe("380px");
		expect(byId("popup").style("max-height")).toBe("var(--available-height)");
	});
});

describe("A submenu's Menu.Positioner", () => {
	const LEFT = { left: 10, top: 300, width: 150, height: 44 };
	const RIGHT = { left: 230, top: 300, width: 150, height: 44 };

	it("puts it beside its trigger, at its top", async () => {
		await placeSubmenu(LEFT);
		expect(corner("Recent positioner")).toEqual(["160px", "300px"]);
		expect(sideOf("Recent positioner")).toEqual(["ui-side-inline-end", "ui-align-start"]);
	});

	it("puts it on the other side at the page's edge", async () => {
		await placeSubmenu(RIGHT);
		expect(corner("Recent positioner")).toEqual(["70px", "300px"]);
		expect(sideOf("Recent positioner")).toEqual(["ui-side-inline-start", "ui-align-start"]);
	});

	it("puts it to the left from right to left", async () => {
		await placeSubmenu(RIGHT, {}, "rtl");
		expect(corner("Recent positioner")).toEqual(["70px", "300px"]);
		expect(sideOf("Recent positioner")).toContain("ui-side-inline-end");
	});

	it("puts it below a trigger that leaves no room beside it", async () => {
		await placeSubmenu({ left: 10, top: 300, width: 370, height: 44 });
		expect(sideOf("Recent positioner")).toContain("ui-side-bottom");
	});

	it("puts it where the app says", async () => {
		await placeSubmenu(LEFT, { positioner: { side: "bottom", align: "start", sideOffset: 4 } });
		expect(corner("Recent positioner")).toEqual(["10px", "348px"]);
	});
});

describe("Menu.List", () => {
	it("is a scroller with its items in it, no higher than the popup", async () => {
		await place();
		expect(byId("list").tag).toBe("scroll-view");
		expect(byId("list").attribute("scroll-orientation")).toBe("vertical");
		expect(byId("list")).toHaveStyle({ "flex-shrink": "1", "min-height": "0" });
	});

	it("scrolls without closing the menu", async () => {
		await place();
		await userEvent.scrollTo(byId("list"), { y: 40 });
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("starts at its top in the menu that opens again, scrolled nowhere", async () => {
		await place();
		const scrolls = vi.fn();
		hostApp.answer("scrollTo", scrolls);
		hostApp.answer("scrollIntoView", scrolls);
		await goBack();
		await later();
		await tap("trigger");
		await later();
		expect(scrolls).not.toHaveBeenCalled();
	});
});
