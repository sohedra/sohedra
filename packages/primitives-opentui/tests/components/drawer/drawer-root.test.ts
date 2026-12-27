// Drawer in the terminal: what opens and closes it, where its snap points put it, and its focus.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import DrawerDemo from "./fixtures/drawer-demo.svelte";
import DrawerNested from "./fixtures/drawer-nested.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(DrawerDemo, { log, ...props });
	const find = (id: string) => setup.renderer.root.findDescendantById(id);
	return {
		log,
		setup,
		frame,
		find,
		press: async (id: string) => {
			const { x, y } = find(id)!;
			await setup.mockMouse.click(x, y);
			await frame();
		},
		/** The first and the last row that shows the popup, of 24. */
		rows: async () => {
			const lines = (await frame()).split("\n");
			return [lines.findIndex((line) => line.startsWith("┌")), lines.length - 1];
		},
	};
}

describe("Drawer.Root", () => {
	it("opens from its trigger, and closes from its Close, a press beside it and Escape", async () => {
		const { log, press, setup, frame } = await draw();
		await press("trigger");
		await press("close");
		await press("trigger");
		await press("backdrop");
		await press("trigger");
		setup.mockInput.pressEscape();
		await new Promise((resolve) => setTimeout(resolve, 60));
		await frame();
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:close-press",
			"false:outside-press",
			"false:escape-key",
		]);
	});

	it("lies where its Viewport puts it", async () => {
		const { rows } = await draw({ defaultOpen: true });
		expect(await rows()).toEqual([8, 23]);
	});

	it.each([
		["a share of the screen", 0.5, 12],
		["rows", 6, 18],
		["a text of rows", "4rem", 20],
	])("moves down to a snap point in %s", async (_, snapPoint, top) => {
		const { rows } = await draw({ defaultOpen: true, snapPoints: [snapPoint, 1], snapPoint });
		expect(await rows()).toEqual([top, 23]);
	});

	it("moves as its snap point changes, and on a new size of the screen", async () => {
		const props = { defaultOpen: true, snapPoints: [0.25, 0.5], defaultSnapPoint: 0.5 };
		const { rows, setup } = await draw(props);
		expect(await rows()).toEqual([12, 23]);
		setup.resize(60, 16);
		expect(await rows()).toEqual([8, 15]);
	});

	it("measures the screen without a Viewport", async () => {
		const { rows } = await draw({ defaultOpen: true, viewport: false, snapPoints: [0.5] });
		expect((await rows())[0]).toBe(4);
	});

	it("moves a popup that its own position holds at the bottom", async () => {
		const popup = { position: "absolute", bottom: 0, height: 10 };
		const { rows } = await draw({ defaultOpen: true, popup, snapPoints: [4, 1] });
		expect((await rows())[0]).toBe(20);
	});

	it.each([true, false])("is drawn nowhere before it is placed, kept mounted: %s", async (kept) => {
		const { setup, press } = await draw({ keepMounted: kept, snapPoints: [6, 1], popup: {} });
		/** The row of the popup in each frame that shows it. */
		const drawnAt = new Set<number>();
		setup.renderer.on("frame", () => {
			const lines = setup.captureCharFrame().split("\n");
			const row = lines.findIndex((line) => line.startsWith("┌"));
			if (row !== -1) drawnAt.add(row);
		});
		await press("trigger");
		await press("title");
		expect([...drawnAt]).toEqual([19]);
	});

	it("keeps the opacity it was given", async () => {
		const popup = { height: 16, opacity: 0.5 };
		const { find, rows } = await draw({ defaultOpen: true, popup, snapPoints: [6] });
		await rows();
		expect(find("popup")!.opacity).toBe(0.5);
	});

	it("goes back to its default snap point as it closes", async () => {
		const { log, press } = await draw({ snapPoints: [0.5, 1], defaultOpen: true, snapPoint: 1 });
		await press("close");
		expect(log).toEqual(["false:close-press", "snap:0.5:close-press"]);
	});

	it("takes focus itself, and gives it back", async () => {
		const { find, setup, frame } = await draw();
		find("trigger")!.focus();
		setup.mockInput.pressEnter();
		await frame();
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("popup");
		setup.mockInput.pressTab();
		setup.mockInput.pressEnter();
		await frame();
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("trigger");
	});

	it("tells an outer drawer of the one in it", async () => {
		const { setup, frame } = await drawnText(DrawerNested, {});
		const enter = async (id: string) => {
			setup.renderer.root.findDescendantById(id)!.focus();
			setup.mockInput.pressEnter();
			return frame();
		};
		await enter("trigger");
		const isNested = () =>
			setup.renderer.root.findDescendantById("state") as { plainText?: string };
		expect(isNested().plainText).toBe("nested false");
		await enter("inner-trigger");
		expect(isNested().plainText).toBe("nested true");
		await enter("inner-close");
		expect(isNested().plainText).toBe("nested false");
	});
});
