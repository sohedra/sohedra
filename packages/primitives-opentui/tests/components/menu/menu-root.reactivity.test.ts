import { describe, expect, it } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));

describe("Menu.Root", () => {
	describe("whose items change while it is open", () => {
		it("has the arrows go through them in the order they are shown in then", async () => {
			const { props, act, openByMouse, press, focused } = await drawMenu();
			await openByMouse();
			props.items = named("Paste", "Copy", "Find", "Cut");
			await act();
			const seen: (string | null)[] = [];
			for (let i = 0; i < 4; i++) {
				await press("Down");
				seen.push(focused());
			}
			expect(seen).toEqual(["item Paste", "item Copy", "item Find", "item Cut"]);
		});

		it.each([
			{ change: "an item came above it", names: ["New", "Copy", "Cut", "Paste"] },
			{ change: "it went first", names: ["Cut", "Copy", "Paste"] },
			{ change: "it went last", names: ["Copy", "Paste", "Cut"] },
			{ change: "others came and went around it", names: ["Find", "Cut", "Undo", "Copy"] },
		])("stays on an item, and Enter picks it, once $change", async ({ names }) => {
			const { log, props, act, openByKey, press, focused, highlighted } = await drawMenu({
				items: named("Copy", "Cut", "Paste"),
			});
			await openByKey();
			await press("Down");
			expect(focused()).toBe("item Cut");
			props.items = named(...names);
			await act();
			expect([highlighted(), focused()]).toEqual([["Cut"], "item Cut"]);
			await press("Enter");
			expect(log).toEqual(["Cut", "false:item-press"]);
		});

		it("takes keys on when the highlighted item goes", async () => {
			const { props, act, openByKey, press, highlighted, listed } = await drawMenu();
			await openByKey();
			await press("Down");
			props.items = named("Copy", "Paste");
			await act();
			expect(listed()).not.toBeNull();
			await press("Home");
			expect(highlighted()).toEqual(["Copy"]);
			await press("Down");
			expect(highlighted()).toEqual(["Paste"]);
		});

		it("takes keys on when all of them go and others come", async () => {
			const { log, props, act, openByKey, press, focused } = await drawMenu();
			await openByKey();
			props.items = [];
			await act();
			props.items = named("Undo", "Redo");
			await act();
			await press("Down");
			expect(focused()).toBe("item Undo");
			await press("Enter");
			expect(log).toEqual(["Undo", "false:item-press"]);
		});

		it("finds an item that came by its name, and one by its new `label`", async () => {
			const { props, act, openByKey, type, focused } = await drawMenu();
			await openByKey();
			props.items = [...named("Copy", "Zoom"), { label: "Cut", props: { label: "Trim" } }];
			await act();
			await type("z");
			expect(focused()).toBe("item Zoom");
			await type("t");
			expect(focused()).toBe("item Zoom");
		});

		it("lets the mouse press an item that came", async () => {
			const { log, props, act, openByMouse, click } = await drawMenu();
			await openByMouse();
			props.items = named("Copy", "Cut", "Paste", "Find");
			await act();
			await click("item Find");
			expect(log).toEqual(["Find", "false:item-press"]);
		});
	});

	it("highlights the first of items that come a moment after a key opened it", async () => {
		const { props, act, focus, press, focused } = await drawMenu({
			items: [],
			root: { onOpenChange: () => queueMicrotask(() => (props.items = named("Copy", "Cut"))) },
		});
		await focus("trigger");
		await press("Down");
		await act();
		expect(focused()).toBe("item Copy");
	});

	describe("while it is open", () => {
		it("follows an item that the app disables and enables again", async () => {
			const { log, props, act, openByKey, press, click } = await drawMenu();
			await openByKey();
			const cut = (disabled: boolean) => [{ label: "Copy" }, { label: "Cut", props: { disabled } }];
			props.items = cut(true);
			await act();
			await press("Down");
			await press("Enter");
			await click("item Cut");
			expect(log).toEqual([]);
			props.items = cut(false);
			await act();
			await click("item Cut");
			expect(log).toEqual(["Cut", "false:item-press"]);
		});

		it("does nothing any more once the app disables it, and works again after", async () => {
			const { log, props, act, openByKey, press, click, type, focused, highlighted, listed } =
				await drawMenu();
			await openByKey();
			props.root = { disabled: true };
			await act();
			await press("Down");
			await type("p");
			expect(focused()).toBe("item Copy");
			expect(highlighted()).toEqual(["Copy"]);
			await press("Enter");
			await click("item Cut");
			await press("Escape");
			await click("page", 35);
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
			props.root = {};
			await act();
			await press("Escape");
			expect(listed()).toBeNull();
		});

		it("follows `loopFocus`, `orientation` and `highlightItemOnHover`", async () => {
			const { props, act, openByKey, press, hover, focused } = await drawMenu();
			await openByKey();
			props.root = { loopFocus: false };
			await act();
			await press("Up");
			expect(focused()).toBe("item Copy");
			props.root = { orientation: "horizontal" };
			await act();
			await press("Down");
			expect(focused()).toBe("item Copy");
			await press("Right");
			expect(focused()).toBe("item Cut");
			props.root = { highlightItemOnHover: false };
			await act();
			await hover("item Paste");
			expect(focused()).toBe("item Cut");
		});

		it("lets the page have its presses once the app makes it no longer modal", async () => {
			const { log, props, act, openByMouse, click } = await drawMenu();
			await openByMouse();
			props.root = { modal: false };
			await act();
			await click("after");
			expect(log).toContain("after");
		});
	});

	it("calls the handlers that the app gave last", async () => {
		const told: string[] = [];
		const { props, act, click } = await drawMenu({
			root: { onOpenChange: () => void told.push("first") },
		});
		props.root = { onOpenChange: () => void told.push("second") };
		await act();
		await click("trigger");
		expect(told).toEqual(["second"]);
	});
});
