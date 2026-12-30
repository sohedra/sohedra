import { describe, expect, it } from "vitest";

import { focusMoved } from "../../kit/kit-focus.js";
import { byId } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";
import { drawDesktop, select, walk } from "../../kit/kit-toolbar.js";

holdTimers();

const ALL = ["undo", "cut", "copy", "left", "right", "help", "size"];

describe("The keys of a toolbar on a desktop", () => {
	it("go through its groups, toggles, link and field, and around its ends", async () => {
		const { desktop } = await drawDesktop();
		expect(await walk(desktop, "ArrowRight", 6)).toEqual(ALL.slice(1));
		await select(2);
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["undo"]);
		await select(0);
		expect(await walk(desktop, "ArrowLeft", 2)).toEqual(["size", "help"]);
	});

	it("stop at its ends without `loopFocus`", async () => {
		const { desktop } = await drawDesktop({ loopFocus: false });
		expect(await walk(desktop, "ArrowLeft", 1)).toEqual(["undo"]);
		await desktop.focus(byId("size"));
		await select(2);
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["size"]);
	});

	it("are up and down in a vertical one, also from right to left", async () => {
		const { desktop } = await drawDesktop({ orientation: "vertical", direction: "rtl" });
		expect(await walk(desktop, "ArrowDown", 2)).toEqual(["cut", "copy"]);
		expect(await walk(desktop, "ArrowUp", 1)).toEqual(["cut"]);
		expect(await walk(desktop, "ArrowLeft", 1)).toEqual(["cut"]);
	});

	it("go the other way from right to left", async () => {
		const { desktop } = await drawDesktop({ direction: "rtl" });
		expect(await walk(desktop, "ArrowLeft", 2)).toEqual(["cut", "copy"]);
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["cut"]);
	});

	it("leave Home, End and an arrow with a modifier to the app", async () => {
		const { desktop } = await drawDesktop({}, "cut");
		await desktop.press("End");
		await desktop.press("Home");
		await desktop.press("ArrowRight", { ctrlKey: true });
		expect(desktop.focused).toBe("cut");
	});

	it("reach a button that is off, unless it says no, but no toggle that is", async () => {
		const { desktop, rerender } = await drawDesktop({
			undo: { disabled: true },
			group: { disabled: true },
			left: { disabled: true },
		});
		expect(await walk(desktop, "ArrowRight", 3)).toEqual(["cut", "copy", "right"]);
		await rerender({ undo: { disabled: true, focusableWhenDisabled: false } });
		expect(byId("undo").attribute("focusable")).toBe(false);
		await desktop.focus(byId("cut"));
		expect(await walk(desktop, "ArrowLeft", 1)).toEqual(["size"]);
		await rerender({ undo: { focusableWhenDisabled: false } });
		await select(2);
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["undo"]);
	});

	it.each(["Enter", " "])("press a button and a link once with %j", async (key) => {
		const { desktop, log } = await drawDesktop();
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		await desktop.focus(byId("help"));
		await desktop.press(key);
		expect(log).toEqual(["undo", "help"]);
	});

	it("press nothing in one that is off but its link", async () => {
		const { desktop, log } = await drawDesktop({ disabled: true });
		await desktop.press("Enter");
		await desktop.focus(byId("help"));
		await desktop.press("Enter");
		expect(log).toEqual(["help"]);
	});

	it("go on from a button that comes later and takes the focus", async () => {
		const { desktop, rerender } = await drawDesktop({}, "cut");
		await rerender({
			hasSave: true,
			onsave: (element) => void element.invoke("setFocus", { focus: true }),
		});
		await focusMoved();
		expect(desktop.focused).toBe("save");
		expect(await walk(desktop, "ArrowRight", 2)).toEqual(["undo", "cut"]);
	});

	it("go on from the button with the focus, once another one came before it", async () => {
		const { desktop, rerender } = await drawDesktop({}, "cut");
		await rerender({ hasSave: true });
		expect(await walk(desktop, "ArrowLeft", 2)).toEqual(["undo", "save"]);
		await rerender({ hasSave: false });
		await desktop.focus(byId("undo"));
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["cut"]);
	});
});
