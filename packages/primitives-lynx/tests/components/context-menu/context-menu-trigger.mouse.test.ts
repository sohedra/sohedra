import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	corner,
	drawDesktop,
	drawPhone,
	isShown,
	layOutMenu,
	rightClick,
	rightDown,
	rightUp,
} from "../../kit/kit-context-menu.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ContextMenuAroundMenu from "./fixtures/context-menu-around-menu.svelte";

holdTimers();

const AT = { x: 100, y: 200 };
/** What covers the page while the menu is open: the mouse is on it, wherever it is on the page. */
const cover = () => byId("portal").children[0]!;

describe("ContextMenu.Trigger under a desktop's mouse", () => {
	it("opens the menu as the right button goes down, and leaves it open as that goes up", async () => {
		const { log } = await drawDesktop();
		await rightDown("photo", AT);
		expect(isShown("popup")).toBe(true);
		await rightUp("Copy", AT);
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it("leaves a click to the app, and a held main button too", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("like"));
		await desktop.hold(byId("photo"));
		await later(1000);
		await desktop.release(byId("photo"));
		expect([isShown("popup"), log]).toEqual([false, ["like"]]);
	});

	it("opens for a right click on a button in it, which that button doesn't hear", async () => {
		const { log } = await drawDesktop();
		await rightClick("like");
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it("leaves a right click to a trigger in it", async () => {
		const { log } = await drawDesktop({ hasFace: true });
		await rightDown("face", AT);
		expect([isShown("face popup"), isShown("popup"), log]).toEqual([true, false, ["face true"]]);
	});

	it.each([
		{ isFaceOff: true, id: "face", opens: ["open trigger-press"] },
		{ disabled: true, id: "photo", opens: [] },
	])("opens nothing for a menu that is disabled: $id", async ({ id, opens, ...props }) => {
		const { log } = await drawDesktop({ hasFace: true, ...props });
		await rightDown(id, AT);
		expect(log).toEqual(opens);
	});

	it("runs the app's own `onmousedown` first, which can keep the menu closed", async () => {
		const { log } = await drawDesktop({
			trigger: { onmousedown: (event) => event.preventSohedraHandler() },
		});
		await rightClick();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("hears no mouse on a phone", async () => {
		const { log } = await drawPhone();
		await rightDown("photo", AT);
		expect(log).toEqual([]);
	});
});

describe("A right click that goes on", () => {
	it("takes the item it is let go on, on macOS", async () => {
		const { log } = await drawDesktop();
		await rightDown("photo", AT);
		await rightUp("Copy", { x: 120, y: 230 });
		await later();
		expect([isShown("popup"), log]).toEqual([
			false,
			["open trigger-press", "Copy", "close item-press"],
		]);
	});

	it.each(["Copy", "Pin", "Large"])("takes none on Windows: %s", async (item) => {
		const { log } = await drawDesktop({}, "windows");
		await rightDown("photo", AT);
		await rightUp(item, { x: 120, y: 230 });
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
		expect(classesOf(item)).not.toContain("ui-checked");
	});

	it.each(["Pin", "Large"])("ticks %s on macOS", async (item) => {
		await drawDesktop();
		await rightDown("photo", AT);
		await rightUp(item, { x: 120, y: 260 });
		expect(classesOf(item)).toContain("ui-checked");
	});

	it("takes an item of a submenu, and not the submenu's trigger", async () => {
		const { log, desktop } = await drawDesktop();
		await rightDown("photo", AT);
		await desktop.hover(byId("Share"));
		await later(400);
		await rightUp("Share", { x: 120, y: 330 });
		await later();
		expect(log).toEqual(["open trigger-press"]);
		await fireEvent(byId("Share"), "tap");
		await rightUp("Mail", { x: 300, y: 330 });
		// Another click began this one.
		expect(log).toEqual(["open trigger-press"]);
	});

	it("goes on into a submenu that the mouse opened", async () => {
		const { log, desktop } = await drawDesktop();
		await rightDown("photo", AT);
		await desktop.hover(byId("Share"));
		await desktop.focus(byId("Share"));
		await desktop.press("ArrowRight");
		await later();
		await rightUp("Mail", { x: 300, y: 330 });
		await later();
		expect([isShown("popup"), log]).toEqual([
			false,
			["open trigger-press", "Mail", "close item-press"],
		]);
	});

	it("takes the opening back when it is let go outside, unless that was quick", async () => {
		const { log } = await drawDesktop();
		await rightDown("photo", AT);
		await later(499);
		await rightUp("page", { x: 10, y: 700 });
		await later();
		expect(isShown("popup")).toBe(true);
		await fireEvent(cover(), "tap");
		await later();
		log.length = 0;
		await rightDown("photo", AT);
		await later(500);
		await fireEvent(cover(), "mouseup", { button: 2 });
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press", "close cancel-open"]]);
	});

	it.each(["positioner", "Share popup"])("leaves the menu open on the %s", async (id) => {
		const { log, desktop } = await drawDesktop();
		await rightDown("photo", AT);
		await later(600);
		if (id === "Share popup") {
			await desktop.focus(byId("Share"));
			await desktop.press("ArrowRight");
		}
		await rightUp(id, { x: 300, y: 330 });
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});
});

describe("A right click while the menu is open", () => {
	it("moves the menu there, on its trigger, and tells the app of it", async () => {
		const { log } = await drawDesktop();
		await rightClick("photo", { x: 100, y: 200 });
		await layOutMenu();
		expect(corner()).toEqual(["102px", "195px"]);
		await fireEvent(cover(), "mousedown", { button: 2, buttons: 2, pageX: 150, pageY: 300 });
		await later();
		expect([isShown("popup"), corner()]).toEqual([true, ["152px", "295px"]]);
		expect(log).toEqual(["open trigger-press", "open trigger-press"]);
	});

	it("is no click, which closes the menu also on its trigger", async () => {
		const { log, desktop } = await drawDesktop();
		await rightClick();
		await desktop.hold(cover(), { x: 150, y: 300 });
		await later(20);
		await desktop.release(cover(), { x: 150, y: 300 });
		await fireEvent(cover(), "tap");
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press", "close outside-press"]]);
	});

	it.each([
		{ what: "a later click", button: 0 },
		{ what: "a later right click", button: 2 },
	])("leaves it to the app whether $what outside closes it", async ({ button }) => {
		const { log } = await drawDesktop({
			onOpenChange: (_, details) => {
				if (details.reason === "outside-press") {
					details.cancel();
				}
			},
		});
		await rightClick();
		await later(600);
		const outside = { button, pageX: 50, pageY: 700 };
		await fireEvent(cover(), "mousedown", { ...outside, buttons: button || 1 });
		await later(50);
		await fireEvent(cover(), "mouseup", outside);
		if (button === 0) {
			await fireEvent(cover(), "tap");
		}
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press", "close outside-press"]]);
	});

	it("is no click after a release that Lynx told nothing of, outside the window", async () => {
		const { log, desktop } = await drawDesktop();
		await rightDown("photo", AT);
		await later(600);
		await desktop.hold(cover(), { x: 50, y: 700 });
		await desktop.release(cover(), { x: 50, y: 700 });
		expect(log).toEqual(["open trigger-press"]);
		await fireEvent(cover(), "tap");
		await later();
		expect(log).toEqual(["open trigger-press", "close outside-press"]);
	});

	it("moves the menu also when it is quick, and the next one presses no item", async () => {
		const { log } = await drawDesktop();
		await rightClick();
		const at = { button: 2, pageX: 150, pageY: 300 };
		await Promise.all([
			fireEvent(cover(), "mousedown", { ...at, buttons: 2 }),
			fireEvent(cover(), "mouseup", at),
		]);
		await later(600);
		await rightDown("Copy", { x: 170, y: 320 });
		await rightUp("Copy", { x: 170, y: 320 });
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press", "open trigger-press"]]);
	});

	it("closes it anywhere else on the page", async () => {
		const { log } = await drawDesktop();
		await rightClick();
		await fireEvent(cover(), "mousedown", { button: 2, buttons: 2, pageX: 50, pageY: 700 });
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press", "close outside-press"]]);
	});

	it("does nothing in the menu, whose items take a click alone", async () => {
		const { log } = await drawDesktop();
		await rightClick();
		await rightDown("Copy", { x: 110, y: 220 });
		await rightUp("Copy", { x: 110, y: 220 });
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it("does nothing on the page once it has closed", async () => {
		const { log } = await drawDesktop();
		await rightClick();
		await fireEvent(cover(), "tap");
		await later();
		log.length = 0;
		await rightDown("save", { x: 50, y: 700 });
		await rightUp("save", { x: 50, y: 700 });
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});
});

describe("An ordinary menu in a context menu's trigger", () => {
	/** The page with the button held on the menu's trigger. */
	async function holdTrigger() {
		const log: string[] = [];
		await render(ContextMenuAroundMenu, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.hold(byId("trigger"));
		await later(600);
		return { log, desktop };
	}

	it.each(["Open", "Wrap", "Large", "notes"])(
		"takes the item that one press from its trigger ends on: %s",
		async (item) => {
			const { log, desktop } = await holdTrigger();
			await desktop.release(byId(item));
			await later();
			expect(log).toEqual(["menu true", item, "menu false"]);
		},
	);

	it("takes no item for a right click, as anywhere", async () => {
		const { log, desktop } = await holdTrigger();
		await desktop.release(byId("trigger"));
		await later();
		await desktop.rightClick(byId("Open"));
		await later();
		expect(log).toEqual(["menu true"]);
	});
});
