import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import type { MenuCheckboxItemChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import type { AppItem } from "./fixtures/menu-app.svelte";
import MenuBoundItems from "./fixtures/menu-bound-items.svelte";

const wrap = (props: AppItem["props"] = {}, rest: AppProps = {}): AppProps => ({
	...rest,
	items: [{ label: "Wrap", kind: "checkbox", props }, { label: "Copy" }],
});

describe("Menu.CheckboxItem", () => {
	it.each(["Enter", "Space", "a click"] as const)(
		"is ticked and unticked by %s, and keeps the menu open",
		async (how) => {
			const { log, openByKey, press, click, ticked, listed, focused } = await drawMenu(wrap());
			await openByKey();
			const toggle = () => (how === "a click" ? click("item Wrap") : press(how));
			await toggle();
			expect(ticked()).toEqual(["Wrap"]);
			await toggle();
			expect(ticked()).toEqual([]);
			expect(log).toEqual(["Wrap:true:item-press", "Wrap:false:item-press"]);
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("item Wrap");
		},
	);

	it("is ticked by a press that began on the trigger, and the menu stays open", async () => {
		const { log, hold, hover, wait, letGo, press, ticked, listed, focused } =
			await drawMenu(wrap());
		await hold("trigger", 3);
		await hover("item Wrap", 3);
		await wait();
		await letGo("item Wrap", 3);
		expect(ticked()).toEqual(["Wrap"]);
		expect(listed()).not.toBeNull();
		expect(log).toEqual(["true:trigger-press", "Wrap:true:item-press"]);
		await press("Down");
		expect(focused()).toBe("item Copy");
	});

	it("closes the menu with `closeOnClick`, once it is ticked", async () => {
		const { log, openByMouse, click, listed, ticked } = await drawMenu(
			wrap({ closeOnClick: true }),
		);
		await openByMouse();
		await click("item Wrap");
		expect(listed()).toBeNull();
		expect(log).toEqual(["Wrap:true:item-press", "false:item-press"]);
		expect(ticked()).toEqual([]);
	});

	it("starts ticked with `defaultChecked`", async () => {
		const { openByMouse, click, ticked } = await drawMenu(wrap({ defaultChecked: true }));
		await openByMouse();
		expect(ticked()).toEqual(["Wrap"]);
		await click("item Wrap");
		expect(ticked()).toEqual([]);
	});

	it("follows a `checked` that the app holds, and changes it when it is bound", async () => {
		const { app, act, click, linesOf } = await drawScreen(MenuBoundItems, {});
		await click("trigger");
		expect(linesOf("item wrap")).toEqual(["wrap off"]);
		await click("item wrap");
		expect(linesOf("item wrap")).toEqual(["wrap on"]);
		expect(app.held()).toEqual({ wrap: true, size: "small" });
		await act(() => app.setWrap(false));
		expect(linesOf("item wrap")).toEqual(["wrap off"]);
	});

	it("stays as it is when the app keeps its own `checked`", async () => {
		const { log, click, linesOf } = await drawScreen(MenuBoundItems, { keeps: true });
		await click("trigger");
		await click("item wrap");
		await click("item wrap");
		expect(linesOf("item wrap")).toEqual(["wrap off"]);
		expect(log).toEqual(["wrap:true", "wrap:true"]);
	});

	it("stays as it is when the app cancels the change", async () => {
		const { openByMouse, click, ticked } = await drawMenu(
			wrap({
				onCheckedChange: (_: boolean, details: MenuCheckboxItemChangeEventDetails) =>
					details.cancel(),
			}),
		);
		await openByMouse();
		await click("item Wrap");
		expect(ticked()).toEqual([]);
	});

	it("runs the app's own press handler first, which can keep it as it is", async () => {
		const seen: string[] = [];
		const { log, openByMouse, click, ticked } = await drawMenu(
			wrap({
				onPress(event: SohedraEvent<object>) {
					seen.push("press");
					event.preventSohedraHandler();
				},
			}),
		);
		await openByMouse();
		await click("item Wrap");
		expect(seen).toEqual(["press"]);
		expect(ticked()).toEqual([]);
		expect(log).toEqual([]);
	});

	it("takes focus but can't be ticked while it is disabled", async () => {
		const { log, openByMouse, press, click, ticked, focused } = await drawMenu(
			wrap({ disabled: true }),
		);
		await openByMouse();
		await press("Down");
		expect(focused()).toBe("item Wrap");
		await press("Enter");
		await press("Space");
		await click("item Wrap");
		expect(ticked()).toEqual([]);
		expect(log).toEqual([]);
	});

	it("can't be ticked in a menu that is disabled", async () => {
		const { log, click, ticked } = await drawMenu(
			wrap({}, { root: { disabled: true, defaultOpen: true } }),
		);
		await click("item Wrap");
		expect(ticked()).toEqual([]);
		expect(log).toEqual([]);
	});

	it("keeps what the app holds when the menu closes and opens again", async () => {
		const { click, press, linesOf } = await drawScreen(MenuBoundItems, {});
		await click("trigger");
		await click("item wrap");
		await press("Escape");
		await click("trigger");
		expect(linesOf("item wrap")).toEqual(["wrap on"]);
	});
});
