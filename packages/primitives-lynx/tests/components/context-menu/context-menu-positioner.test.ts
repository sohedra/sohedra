import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	corner,
	drawDesktop,
	drawPhone,
	layOutMenu,
	longPress,
	rightClick,
	tap,
} from "../../kit/kit-context-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const sideOf = (id: string) => classesOf(id).filter((name) => /^ui-(side|align)/.test(name));

describe("ContextMenu.Positioner", () => {
	it("puts the menu below the finger, beside its tip", async () => {
		await drawPhone();
		await longPress("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["102px", "205px"]);
		expect(sideOf("positioner")).toEqual(["ui-side-bottom", "ui-align-start"]);
	});

	it("puts it right at the mouse", async () => {
		await drawDesktop();
		await rightClick("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["102px", "195px"]);
	});

	it.each([
		{ bar: "the phone's app has", inView: 0, onScreen: 90, top: "295px" },
		{ bar: "the page has itself", inView: 90, onScreen: 90, top: "205px" },
	])("puts it at the finger on a page below a bar that $bar", async ({ inView, onScreen, top }) => {
		await drawPhone();
		const page = { left: 0, width: 390, height: 754 };
		const menu = { left: 0, top: 0, width: 160, height: 120 };
		hostApp.answer("boundingClientRect", ({ relativeTo }, element) => {
			if (element !== byId("page")) return menu;
			return { ...page, top: relativeTo === "screen" ? onScreen : inView };
		});
		// Lynx counts it from the corner of its view.
		await longPress("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["102px", top]);
	});

	it.each([
		{ how: "moves it up", positioner: {}, top: "719px", side: "ui-side-bottom" },
		{
			how: "puts it above, when told to flip",
			positioner: { collisionAvoidance: { side: "flip" } },
			top: "675px",
			side: "ui-side-top",
		},
	] as const)("$how for a finger low on the page", async ({ positioner, top, side }) => {
		await drawPhone({ positioner });
		await longPress("photo", { x: 100, y: 790 });
		await layOutMenu();
		expect(corner()[1]).toBe(top);
		expect(sideOf("popup")).toContain(side);
	});

	it("moves it to the left by as much as its arrow needs to point at the finger", async () => {
		await drawPhone({ hasArrow: true });
		await longPress("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["99px", "205px"]);
		expect(byId("arrow").style("left")).toBe("0px");
	});

	it("keeps it in the page for a finger at its right edge", async () => {
		await drawPhone();
		await longPress("photo", { x: 380, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["225px", "205px"]);
	});

	it("puts it where the app says, without the finger's own offsets", async () => {
		const { api, rerender } = await drawPhone({ positioner: { side: "right", align: "center" } });
		await longPress("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["110px", "145px"]);
		await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
		await rerender({ positioner: { anchor: api.save, sideOffset: 8, alignOffset: 0 } });
		await later();
		expect(corner()).toEqual(["20px", "548px"]);
	});

	it("puts a submenu beside its trigger", async () => {
		await drawPhone();
		await longPress("photo", { x: 20, y: 200 });
		await layOutMenu();
		await fireEvent.layout(byId("Share"), { left: 22, top: 293, width: 160, height: 44 });
		await tap("Share");
		await fireEvent.layout(byId("Share positioner"), { left: 0, top: 0, width: 160, height: 44 });
		await later();
		expect([byId("Share positioner").style("left"), byId("Share positioner").style("top")]).toEqual(
			["182px", "293px"],
		);
		expect(sideOf("Share popup")).toContain("ui-side-inline-end");
	});
});
