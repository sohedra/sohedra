import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu, drawSearch } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));
const SIZE: AppItem = { label: "Size", items: named("Small", "Large") };
const COLOR: AppItem = { label: "Color", filter: {}, items: named("Amber", "Blue", "Coral") };
const items = [{ label: "Copy" }, SIZE, COLOR];

/** A menu with a plain submenu and one that filters. It filters itself, unless it `isPlain`. */
async function draw(props: AppProps = {}, isPlain = false) {
	const menu = await (isPlain ? drawMenu({ items, ...props }) : drawSearch({ items, ...props }));
	return {
		...menu,
		opened: () => ["popup", "popup Size", "popup Color"].filter((id) => menu.listed(id) !== null),
	};
}

describe("Menu.Input with submenus", () => {
	it("goes into a plain one with the arrow or Enter, and back to its trigger", async () => {
		const { openByKey, press, focused, opened, highlighted } = await draw();
		for (const key of ["Right", "Enter"] as const) {
			await openByKey();
			await press("Down");
			await press(key);
			expect(focused()).toBe("item Small");
			expect(opened()).toEqual(["popup", "popup Size"]);
			await press("Left");
			expect(focused()).toBe("input");
			expect(highlighted()).toEqual(["Size"]);
			expect(opened()).toEqual(["popup"]);
			await press("Escape");
		}
	});

	it("goes into one that filters, whose field has focus and filters that alone", async () => {
		const { openByKey, press, type, focused, names, found, textIn, highlighted } = await drawSearch(
			{ items },
		);
		await openByKey();
		await press("End");
		await press("Right");
		expect(focused()).toBe("input Color");
		expect(highlighted()).toEqual([]);
		await type("bl");
		expect(names("list Color")).toEqual(["Blue"]);
		expect(textIn("input")).toBe("");
		expect(found()).toEqual(["Copy", "Size", "Color"]);
		await press("Down");
		expect(focused()).toBe("input Color");
	});

	it("takes the arrows for its text first, and for the submenus at the text's ends", async () => {
		const { openByMouse, type, press, focused, opened } = await draw();
		await openByMouse();
		await type("col");
		await press("Down");
		await press("Left");
		await press("Right");
		expect(opened()).toEqual(["popup"]);
		await press("Right");
		expect(focused()).toBe("input Color");
		await type("a");
		await press("Left");
		expect(opened()).toEqual(["popup", "popup Color"]);
		await press("Left");
		expect(opened()).toEqual(["popup"]);
		expect(focused()).toBe("input");
	});

	it("has the arrows the other way round right to left", async () => {
		const { openByKey, press, type, focused, opened } = await draw({ direction: "rtl" });
		await openByKey();
		await press("End");
		await press("Left");
		expect(focused()).toBe("input Color");
		await press("Right");
		expect(opened()).toEqual(["popup"]);
		expect(focused()).toBe("input");
		await type("col");
		await press("Down");
		await press("Left");
		expect(focused()).toBe("input Color");
	});

	it("gets focus and the highlight back on Escape, which closes that submenu alone", async () => {
		const { openByKey, press, focused, highlighted, opened } = await draw();
		await openByKey();
		await press("End");
		await press("Enter");
		expect(focused()).toBe("input Color");
		await press("Escape");
		expect(opened()).toEqual(["popup"]);
		expect(focused()).toBe("input");
		expect(highlighted()).toEqual(["Color"]);
	});

	it("highlights nothing on the opening after Escape closed the submenu and the menu", async () => {
		const { openByKey, openByMouse, press, highlighted, opened } = await draw({
			portal: { keepMounted: true },
			items: [{ ...COLOR, root: { closeParentOnEsc: true } }],
		});
		await openByKey();
		await press("Right");
		await press("Escape");
		expect(opened()).toEqual([]);
		await openByMouse();
		expect(highlighted()).toEqual([]);
	});

	it("of a submenu goes back to the field of the menu on Shift+Tab", async () => {
		const { openByKey, press, focused, opened } = await draw();
		await openByKey();
		await press("End");
		await press("Right");
		await press("Tab", { shift: true });
		expect(opened()).toEqual(["popup"]);
		expect(focused()).toBe("input");
	});

	it("of a submenu closes all of it with the item that Enter presses, and empties both texts", async () => {
		const { log, openByMouse, type, press, focused, opened, openByKey, textIn } = await draw();
		await openByMouse();
		await type("col");
		await press("Down");
		await press("Right");
		await type("am");
		await press("Down");
		log.length = 0;
		await press("Enter");
		expect(opened()).toEqual([]);
		expect(focused()).toBe("trigger");
		expect(log).toContain("Amber");
		await openByKey();
		await press("End");
		await press("Right");
		expect(textIn("input")).toBe("");
		expect(textIn("input Color")).toBe("");
	});

	it("of a submenu does nothing any more once the app disables the whole menu", async () => {
		const { log, props, act, openByKey, press, click, opened } = await draw();
		await openByKey();
		await press("End");
		await press("Right");
		log.length = 0;
		props.root = { disabled: true };
		await act();
		await click("item Amber");
		expect(log).toEqual([]);
		expect(opened()).toEqual(["popup", "popup Color"]);
	});

	describe("one that hover opened", () => {
		it("keeps focus in the field until the mouse is in it, and gives it back after", async () => {
			const { openByMouse, hover, wait, focused, opened, highlighted } = await draw();
			await openByMouse();
			await hover("item Color");
			await wait();
			expect(opened()).toEqual(["popup", "popup Color"]);
			expect(focused()).toBe("input");
			await hover("list Color");
			expect(focused()).toBe("input Color");
			await hover("item Copy");
			await wait();
			expect(opened()).toEqual(["popup"]);
			expect(highlighted()).toEqual(["Copy"]);
			await hover("item Size");
			expect(focused()).toBe("input");
		});

		it("is entered with Enter and with the arrow", async () => {
			for (const key of ["Enter", "Right"] as const) {
				const { openByMouse, hover, wait, press, focused, opened } = await draw();
				await openByMouse();
				await hover("item Color");
				await wait();
				await press(key);
				expect(focused()).toBe("input Color");
				expect(opened()).toEqual(["popup", "popup Color"]);
			}
		});

		it("closes once the text of the menu drops its trigger", async () => {
			const { openByMouse, hover, wait, type, focused, opened, names } = await draw();
			await openByMouse();
			await hover("item Size");
			await wait();
			await type("s");
			expect(opened()).toEqual(["popup", "popup Size"]);
			await type("x");
			expect(opened()).toEqual(["popup"]);
			expect(names("list")).toEqual([]);
			expect(focused()).toBe("input");
		});
	});

	it("keeps the trigger of a submenu that the app keeps open, whatever is typed", async () => {
		const { openByMouse, hover, wait, type, names, listed } = await draw({
			items: [{ ...SIZE, root: { onOpenChange: (open, details) => !open && details.cancel() } }],
		});
		await openByMouse();
		await hover("item Size");
		await wait();
		await type("x");
		expect(names("list")).toEqual(["Size"]);
		expect(listed("popup Size")).not.toBeNull();
	});

	it("is entered by a click on the trigger of a submenu that filters", async () => {
		const { openByMouse, click, type, focused, names } = await draw();
		await openByMouse();
		await click("item Color");
		expect(focused()).toBe("input Color");
		await type("co");
		await click("item Color");
		expect(focused()).toBe("input Color");
		expect(names("list Color")).toEqual(["Coral"]);
	});

	it("keeps focus in the field of an open submenu while the mouse moves over its trigger", async () => {
		const { openByMouse, click, hover, focused, opened } = await draw();
		await openByMouse();
		await click("item Color");
		await hover("item Color", 4);
		expect(focused()).toBe("input Color");
		expect(opened()).toEqual(["popup", "popup Color"]);
	});

	describe("in a submenu of a plain menu", () => {
		it("filters that alone, and its trigger gets focus back", async () => {
			const { openByKey, press, type, focused, names, opened } = await draw({}, true);
			await openByKey();
			await press("End");
			await press("Right");
			expect(focused()).toBe("input Color");
			await type("am");
			expect(names("list Color")).toEqual(["Amber"]);
			await press("Home");
			await press("Left");
			expect(opened()).toEqual(["popup"]);
			expect(focused()).toBe("item Color");
			await press("Up");
			expect(focused()).toBe("item Size");
		});

		it.each(["Enter", "Space", "Right"] as const)(
			"opens on %s with its first item highlighted",
			async (key) => {
				const { openByKey, press, focused, highlighted } = await draw({}, true);
				await openByKey("Up");
				await press(key);
				expect(focused()).toBe("input Color");
				expect(highlighted("list Color")).toEqual(["Amber"]);
			},
		);

		it("is entered with the arrow once hover opened it, and closed by the arrow back on its trigger", async () => {
			const { openByMouse, hover, wait, press, focused, opened } = await draw({}, true);
			await openByMouse();
			await hover("item Color");
			await wait();
			expect(focused()).toBe("item Color");
			await press("Left");
			expect(opened()).toEqual(["popup"]);
			await press("Right");
			expect(focused()).toBe("input Color");
		});
	});
});

describe("The arrow that closes a submenu of a horizontal menu", () => {
	const horizontal = { orientation: "horizontal" } as const;

	it.each([
		{ menu: "searches", submenu: "doesn't", on: "input" },
		{ menu: "searches", submenu: "does", on: "input" },
		{ menu: "doesn't search", submenu: "does", on: "item Copy" },
	])(
		"also goes on in the menu, which $menu, where the submenu $submenu",
		async ({ menu, submenu, on }) => {
			const color = { ...COLOR, filter: submenu === "does" ? {} : undefined };
			const { openByKey, press, opened, highlighted, focused } = await draw(
				{ root: horizontal, items: [{ label: "Copy" }, color, { label: "Paste" }] },
				menu !== "searches",
			);
			await openByKey();
			await press("Right");
			await press("Down");
			expect(opened()).toEqual(["popup", "popup Color"]);
			await press("Left");
			expect([opened(), highlighted(), focused()]).toEqual([["popup"], ["Copy"], on]);
		},
	);

	it("goes nowhere when the app refuses the close", async () => {
		const root: AppItem["root"] = { onOpenChange: (open, details) => !open && details.cancel() };
		const { openByKey, press, opened, highlighted, focused } = await draw(
			{ root: horizontal, items: [{ label: "Copy" }, { ...COLOR, root }] },
			true,
		);
		await openByKey();
		await press("Right");
		await press("Down");
		await press("Left");
		expect(opened()).toEqual(["popup", "popup Color"]);
		expect([highlighted("popup"), focused()]).toEqual([[], "input Color"]);
	});
});
