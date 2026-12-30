import { describe, expect, it } from "vitest";

import type { MenuRootChangeEventDetails } from "../../../src/index.js";
import { drawMenu } from "../../kit/kit-menu.js";

describe("Menu.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { log, app, act, names, listed } = await drawMenu({ open: false });
		await act(() => app.setOpen(true));
		expect(names()).toEqual(["Copy", "Cut", "Paste"]);
		await act(() => app.setOpen(false));
		expect(listed()).toBeNull();
		expect(log).toEqual([]);
	});

	it.each([
		{ name: "Escape", by: "escape-key" },
		{ name: "an item", by: "item-press" },
	])("is open from the start with `defaultOpen`, and $name closes it", async ({ name, by }) => {
		const { log, press, click, listed } = await drawMenu({ root: { defaultOpen: true } });
		expect(listed()).not.toBeNull();
		await (name === "Escape" ? press("Escape") : click("item Copy"));
		expect(listed()).toBeNull();
		expect(log.at(-1)).toBe(`false:${by}`);
	});

	it("stays open when the app cancels the close, whatever asked for it", async () => {
		const { log, press, click, listed } = await drawMenu({
			root: {
				defaultOpen: true,
				onOpenChange: (open, details) => {
					if (!open) {
						details.cancel();
					}
				},
			},
		});
		await press("Escape");
		await click("page", 35);
		await click("item Copy");
		expect(listed()).not.toBeNull();
		expect(log).toEqual(["false:escape-key", "false:outside-press", "Copy", "false:item-press"]);
	});

	it("stays as it is when the app keeps its own `open`", async () => {
		const { log, click, press, app, act, listed, linesOf } = await drawMenu({
			open: false,
			keepsOpen: true,
		});
		await click("trigger");
		expect(listed()).toBeNull();
		expect(linesOf("trigger")).toEqual(["Edit ▼"]);
		await act(() => app.setOpen(true));
		await press("Escape");
		expect(listed()).not.toBeNull();
		expect(log).toEqual(["true:trigger-press", "false:escape-key"]);
	});

	it("stays closed when the app cancels the opening", async () => {
		const { focus, press, click, listed, focused } = await drawMenu({
			root: { onOpenChange: (_, details) => details.cancel() },
		});
		await focus("trigger");
		await press("Down");
		await click("trigger");
		expect(listed()).toBeNull();
		expect(focused()).toBe("trigger");
	});

	it("names its trigger and the event as it opens and closes", async () => {
		const told: MenuRootChangeEventDetails[] = [];
		const { click, focus, press } = await drawMenu({
			root: { modal: false, onOpenChange: (_, details) => void told.push(details) },
		});
		await click("trigger");
		await click("trigger");
		await focus("trigger");
		await press("Down");
		await press("Escape");
		const triggers = told.map(({ trigger }) => trigger?.renderable?.id);
		expect(triggers).toEqual(["trigger", "trigger", "trigger", "trigger"]);
		expect(told.map(({ event }) => event && ("name" in event ? event.name : event.type))).toEqual([
			"down",
			"down",
			"down",
			"escape",
		]);
	});

	describe("close()", () => {
		it("closes with a reason of its own, submenus included", async () => {
			const { log, app, act, openByKey, press, listed } = await drawMenu({
				items: [{ label: "Share", items: [{ label: "Mail" }] }],
			});
			await openByKey();
			await press("Right");
			expect(listed("popup Share")).not.toBeNull();
			log.length = 0;
			await act(app.close);
			expect(listed()).toBeNull();
			expect(listed("popup Share")).toBeNull();
			expect(log).toEqual(["false:imperative-action", "Share:false:imperative-action"]);
		});

		it("tells the app nothing while the menu is closed", async () => {
			const { log, app, act, openByMouse } = await drawMenu();
			await act(app.close);
			expect(log).toEqual([]);
			await openByMouse();
			await act(app.close);
			await act(app.close);
			expect(log).toEqual(["false:imperative-action"]);
		});
	});

	it("opens a submenu that the app holds open along with the menu", async () => {
		const { openByMouse, listed } = await drawMenu({
			items: [{ label: "Share", root: { open: true }, items: [{ label: "Mail" }] }],
		});
		await openByMouse();
		expect(listed("popup Share")).not.toBeNull();
	});
});
