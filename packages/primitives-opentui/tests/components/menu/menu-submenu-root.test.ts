import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

const items: AppItem[] = [
	{ label: "Copy" },
	{
		label: "Share",
		items: [{ label: "Mail" }, { label: "More", items: [{ label: "Fax" }, { label: "Post" }] }],
	},
	{ label: "Print", items: [{ label: "All" }] },
];

/** The app with its menu opened by a key, and the highlight on "Share". */
async function drawOnShare(props: AppProps = {}) {
	const menu = await drawMenu({ items, ...props });
	await menu.openByKey();
	await menu.press("Down");
	menu.log.length = 0;
	const popups = ["popup", "popup Share", "popup More", "popup Print"];
	return { ...menu, opened: () => popups.filter((id) => menu.listed(id) !== null) };
}

describe("Menu.SubmenuRoot", () => {
	it.each([
		{ key: "Right", why: "list-navigation" },
		{ key: "Enter", why: "trigger-press" },
		{ key: "Space", why: "trigger-press" },
	] as const)("opens on $key, on its first item", async ({ key, why }) => {
		const { log, press, focused, highlighted, opened } = await drawOnShare();
		await press(key);
		expect(opened()).toEqual(["popup", "popup Share"]);
		expect(focused()).toBe("item Mail");
		expect(highlighted("popup Share")).toEqual(["Mail"]);
		expect(highlighted()).toEqual([]);
		expect(log).toEqual([`Share:true:${why}`]);
	});

	it("closes on the arrow back, and the menu goes on from its trigger", async () => {
		const { log, press, focused, highlighted, opened } = await drawOnShare();
		await press("Right");
		await press("Left");
		expect(opened()).toEqual(["popup"]);
		expect(focused()).toBe("item Share");
		expect(highlighted()).toEqual(["Share"]);
		expect(log).toEqual(["Share:true:list-navigation", "Share:false:list-navigation"]);
		await press("Down");
		expect(focused()).toBe("item Print");
	});

	it("opens and closes with the other arrows right to left", async () => {
		const { press, opened } = await drawOnShare({ direction: "rtl" });
		await press("Right");
		expect(opened()).toEqual(["popup"]);
		await press("Left");
		expect(opened()).toEqual(["popup", "popup Share"]);
		await press("Right");
		expect(opened()).toEqual(["popup"]);
	});

	it("goes two levels deep and back, a level at a time", async () => {
		const { press, focused, opened } = await drawOnShare();
		await press("Right");
		await press("Down");
		await press("Right");
		expect(focused()).toBe("item Fax");
		expect(opened()).toEqual(["popup", "popup Share", "popup More"]);
		await press("Down");
		expect(focused()).toBe("item Post");
		await press("Left");
		expect(focused()).toBe("item More");
		await press("Left");
		expect(focused()).toBe("item Share");
		expect(opened()).toEqual(["popup"]);
	});

	it("has arrows, Home, End and typed names of its own, which leave the menu where it is", async () => {
		const { press, type, focused, highlighted } = await drawOnShare();
		await press("Right");
		await press("End");
		expect(focused()).toBe("item More");
		await press("Down");
		expect(focused()).toBe("item Mail");
		await type("p");
		expect(focused()).toBe("item Mail");
		await type("mo");
		expect(focused()).toBe("item More");
		expect(highlighted()).toEqual([]);
	});

	it("doesn't go around with its own `loopFocus={false}`", async () => {
		const { press, focused } = await drawOnShare({
			items: [
				{ label: "Copy" },
				{
					label: "Share",
					root: { loopFocus: false },
					items: [{ label: "Mail" }, { label: "Chat" }],
				},
			],
		});
		await press("Right");
		await press("Up");
		expect(focused()).toBe("item Mail");
	});

	it("closes with the whole menu once an item in it is pressed, each telling once", async () => {
		const { log, press, focused, opened } = await drawOnShare();
		await press("Right");
		await press("Down");
		await press("Right");
		log.length = 0;
		await press("Enter");
		expect(opened()).toEqual([]);
		expect(focused()).toBe("trigger");
		expect([...log].sort()).toEqual([
			"Fax",
			"More:false:item-press",
			"Share:false:item-press",
			"false:item-press",
		]);
	});

	it("stays open with the menu for an item that has `closeOnClick={false}`", async () => {
		const { log, press, opened, focused } = await drawOnShare({
			items: [
				{ label: "Copy" },
				{ label: "Share", items: [{ label: "Mail", props: { closeOnClick: false } }] },
			],
		});
		await press("Right");
		log.length = 0;
		await press("Enter");
		expect(log).toEqual(["Mail"]);
		expect(opened()).toEqual(["popup", "popup Share"]);
		expect(focused()).toBe("item Mail");
	});

	it("closes along when the app closes the menu", async () => {
		const { app, act, press, opened } = await drawOnShare({ open: false });
		await press("Right");
		await act(() => app.setOpen(false));
		expect(opened()).toEqual([]);
	});

	it("stays closed when the app cancels its opening, and open when it cancels the close", async () => {
		let isCanceled = true;
		const { press, opened } = await drawOnShare({
			items: [
				{ label: "Copy" },
				{
					label: "Share",
					items: [{ label: "Mail" }],
					root: { onOpenChange: (_, details) => isCanceled && details.cancel() },
				},
			],
		});
		await press("Right");
		expect(opened()).toEqual(["popup"]);
		isCanceled = false;
		await press("Right");
		isCanceled = true;
		await press("Left");
		expect(opened()).toEqual(["popup", "popup Share"]);
	});

	it("moves a menu that lies the other way on, with the arrow back that is that menu's own", async () => {
		const sideways = {
			root: { orientation: "horizontal" },
			popup: { flexDirection: "row" },
		} as const;
		const { openByKey, press, focused, listed } = await drawMenu({
			...sideways,
			items: [
				{ label: "Copy" },
				{ label: "Share", items: [{ label: "Mail" }] },
				{ label: "Print" },
			],
		});
		await openByKey();
		await press("Right");
		expect(focused()).toBe("item Share");
		await press("Down");
		expect(focused()).toBe("item Mail");
		await press("Left");
		expect(listed("popup Share")).toBeNull();
		expect(focused()).toBe("item Copy");
	});

	it("is disabled with its own `disabled`: its trigger takes focus and opens nothing", async () => {
		const { log, press, click, focused, opened } = await drawOnShare({
			items: [
				{ label: "Copy" },
				{ label: "Share", root: { disabled: true }, items: [{ label: "Mail" }] },
			],
		});
		expect(focused()).toBe("item Share");
		await press("Right");
		await press("Enter");
		await click("item Share");
		expect(opened()).toEqual(["popup"]);
		expect(log).toEqual([]);
	});

	it("opened by a click has focus on itself, and the arrows go in", async () => {
		const { click, press, opened, focused } = await drawOnShare({
			items: [
				{ label: "Copy" },
				{ label: "Share", props: { openOnHover: false }, items: [{ label: "Mail" }] },
			],
		});
		await click("item Share");
		expect(opened()).toEqual(["popup", "popup Share"]);
		await press("Right");
		expect(focused()).toBe("item Mail");
		await click("item Share");
		expect(opened()).toEqual(["popup"]);
	});
});
