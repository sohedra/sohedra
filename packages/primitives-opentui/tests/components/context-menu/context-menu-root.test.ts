import { describe, expect, it, onTestFinished } from "vitest";

import type { ContextMenuRootChangeEventDetails } from "../../../src/index.js";
import { drawContextMenu, RIGHT } from "../../kit/kit-context-menu.js";

describe("ContextMenu.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { app, act, shown, told } = await drawContextMenu({ open: false });
		await act(() => app.setOpen(true));
		expect(shown()).not.toBeNull();
		await act(() => app.setOpen(false));
		expect(shown()).toBeNull();
		expect(told()).toEqual([]);
	});

	it("stays closed when the app cancels the opening, or keeps its own `open`", async () => {
		const canceling = await drawContextMenu({
			root: { onOpenChange: (_, details) => details.cancel() },
		});
		await canceling.rightClick("files");
		expect(canceling.shown()).toBeNull();
		const keeping = await drawContextMenu({ open: false, keepsOpen: true });
		await keeping.rightClick("files");
		expect(keeping.shown()).toBeNull();
		expect(keeping.told()).toEqual(["true:trigger-press"]);
	});

	it("gives the app the mouse event that opened it", async () => {
		const heard: ContextMenuRootChangeEventDetails[] = [];
		const { rightClick } = await drawContextMenu({
			root: { onOpenChange: (_, details) => void heard.push(details) },
		});
		await rightClick("files", { dx: 4, dy: 2 });
		expect(heard[0]!.event).toMatchObject({ type: "down", button: RIGHT, x: 4, y: 3 });
	});

	it("close() closes it, and unmount() takes away a popup that the app kept", async () => {
		const { app, act, rightClick, shown, told } = await drawContextMenu({
			root: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			},
		});
		await rightClick("files");
		await act(app.close);
		expect(told()).toEqual(["true:trigger-press", "false:imperative-action"]);
		expect(shown()).not.toBeNull();
		await act(app.unmount);
		expect(shown()).toBeNull();
	});

	it.each([
		{ how: "Escape", by: "escape-key" },
		{ how: "Tab", by: "focus-out" },
		{ how: "an item", by: "item-press" },
		{ how: "a press outside", by: "outside-press" },
	])("closes with $how, and gives focus back to what had it", async ({ how, by }) => {
		const { focus, rightClick, press, click, shown, focused, told } = await drawContextMenu();
		await focus("plan.md");
		await rightClick("files", { dx: 15 });
		expect(focused()).toBe("popup");
		told();
		await {
			Escape: () => press("Escape"),
			Tab: () => press("Tab"),
			"an item": () => click("item Copy", 3),
			"a press outside": () => click("after"),
		}[how]!();
		expect(shown()).toBeNull();
		expect(focused()).toBe("plan.md");
		expect(told().filter((entry) => entry !== "Copy")).toEqual([`false:${by}`]);
	});

	it("goes through its items with the arrows and typed names, and presses one with Enter", async () => {
		const { rightClick, press, type, focused, told } = await drawContextMenu();
		await rightClick("files", { dx: 15 });
		await press("Down");
		expect(focused()).toBe("item Copy");
		await press("Up");
		expect(focused()).toBe("item Share");
		await type("p");
		expect(focused()).toBe("item Paste");
		await press("Enter");
		expect(told()).toEqual(["true:trigger-press", "Paste", "false:item-press"]);
	});

	it("ticks its checkbox and radio items, and stays open for those", async () => {
		const { rightClick, click, shown } = await drawContextMenu();
		await rightClick("files", { dx: 15 });
		await click("item Hidden");
		await click("item date");
		expect(shown()).toEqual(expect.arrayContaining(["Hidden files ✓", "By name", "By date ●"]));
	});

	it("opens a submenu beside its item, by a key and under the mouse, and closes with it", async () => {
		const { rightClick, press, hover, wait, click, at, boxOf, focused, shown, told } =
			await drawContextMenu();
		await rightClick("files", { dx: 15 });
		await press("Up");
		await press("Right");
		expect(focused()).toBe("item Mail");
		const [x, y, width] = boxOf("item Share");
		expect(at("popup Share")).toEqual([x + width, y]);
		await press("Escape");
		expect(focused()).toBe("item Share");
		expect(shown()).not.toBeNull();
		await hover("item Copy");
		await hover("item Share");
		await wait(200);
		told();
		await click("item Mail");
		expect(shown()).toBeNull();
		expect(told()).toEqual(["Mail", "false:item-press", "share:false:item-press"]);
	});

	it("leaves the arrows that close a submenu alone in itself, right to left too", async () => {
		const { rightClick, press, focused, shown } = await drawContextMenu({ direction: "rtl" });
		await rightClick("files", { dx: 25 });
		await press("Right");
		expect(shown()).not.toBeNull();
		await press("Up");
		await press("Left");
		expect(focused()).toBe("item Mail");
		await press("Right");
		expect(focused()).toBe("item Share");
	});

	it("covers the app: a press outside closes it and reaches nothing", async () => {
		const { rightClick, click, told } = await drawContextMenu({ backdrop: true });
		await rightClick("files", { dx: 15 });
		await click("before");
		expect(told()).toEqual(["true:trigger-press", "false:outside-press"]);
	});

	it("does nothing while it is disabled, and leaves the click to an area around it", async () => {
		const { rightClick, shown, told } = await drawContextMenu({ root: { disabled: true } });
		await rightClick("files");
		expect(shown()).toBeNull();
		expect(told()).toEqual([]);
		const inner = await drawContextMenu({ row: { disabled: true } });
		await inner.rightClick("notes.txt");
		expect(inner.shown()).not.toBeNull();
	});
});

describe("ContextMenu.Positioner", () => {
	it("puts the menu below the mouse, from its cell on, also on the next opening", async () => {
		const { rightClick, press, at } = await drawContextMenu();
		await rightClick("files", { dx: 5, dy: 2 });
		expect(at()).toEqual([5, 4]);
		await press("Escape");
		await rightClick("files", { dx: 12, dy: 0 });
		expect(at()).toEqual([12, 2]);
	});

	it("puts it to the left of the mouse right to left", async () => {
		const { rightClick, boxOf } = await drawContextMenu({ direction: "rtl" });
		await rightClick("files", { dx: 25 });
		const [x, , width] = boxOf("popup");
		expect(x + width).toBe(26);
	});

	it("shifts it into the terminal at its corner, or turns it with `collisionAvoidance`", async () => {
		const corner = { width: 50, height: 18 } as const;
		const shifted = await drawContextMenu(corner);
		await shifted.rightClick("files", { dx: 48, dy: 16 });
		const [x, y, width, height] = shifted.boxOf("popup");
		expect([x + width, y + height]).toEqual([49, 20]);
		const turned = await drawContextMenu({
			...corner,
			positioner: { collisionAvoidance: { side: "flip" } },
		});
		await turned.rightClick("files", { dx: 20, dy: 16 });
		// Its last row is the one above the mouse.
		expect(turned.boxOf("popup")[1] + turned.boxOf("popup")[3]).toBe(turned.boxOf("files")[1] + 16);
	});

	it("takes the app's side, alignment and offsets", async () => {
		const { rightClick, at } = await drawContextMenu({
			positioner: { side: "right", align: "start", sideOffset: 2, alignOffset: 1 },
		});
		await rightClick("files", { dx: 5, dy: 0 });
		expect(at()).toEqual([8, 2]);
	});

	it("stays in the terminal as that is resized", async () => {
		const { setup, act, rightClick, boxOf } = await drawContextMenu();
		await rightClick("files", { dx: 25 });
		await act(() => setup.resize(30, 20));
		expect(boxOf("popup")[0] + boxOf("popup")[2]).toBeLessThanOrEqual(30);
	});
});

describe("ContextMenu.Root that is kept or goes", () => {
	it("keeps its popup with `keepMounted`, out of reach while it is closed", async () => {
		const { find, focus, press, click, rightClick, shown, focused, told } = await drawContextMenu({
			portal: { keepMounted: true },
		});
		const popup = find("popup");
		expect(shown()).toBeNull();
		await focus("plan.md");
		await press("Tab");
		expect(focused()).toBe("after");
		await rightClick("files", { dx: 15 });
		expect(find("popup")).toBe(popup);
		expect(shown()).not.toBeNull();
		await press("Escape");
		told();
		await click("before");
		expect(told()).toEqual(["before"]);
	});

	it("opened time and again makes Node.js warn of no leak", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const { rightClick, press } = await drawContextMenu({ row: {} });
		for (let i = 0; i < 12; i++) {
			await rightClick(i % 2 ? "files" : "notes.txt", { dx: 1 });
			await press("Escape");
		}
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});
});
