import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuDetached from "./fixtures/menu-detached.svelte";

const NOTES = "trigger notes.txt";
const PLAN = "trigger plan.md";

const draw = (props: ComponentProps<typeof MenuDetached> = {}) => drawScreen(MenuDetached, props);

describe("Menu.Root with a handle", () => {
	it("opens from each of its triggers, beside it and with its payload", async () => {
		const { log, click, press, boxOf, linesOf, focused } = await draw();
		await click(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
		expect(boxOf("popup")[0]).toBe(boxOf(PLAN)[0]);
		expect(linesOf(PLAN)).toEqual(["plan.md ▲"]);
		expect(linesOf(NOTES)).toEqual(["notes.txt ▼"]);
		await press("Escape");
		expect(focused()).toBe(PLAN);
		await click(NOTES);
		expect(linesOf("file")).toEqual(["notes.txt"]);
		await click("item Open");
		expect(focused()).toBe(NOTES);
		expect(log).toEqual([
			`true:trigger-press:${PLAN}`,
			`false:escape-key:${PLAN}`,
			`true:trigger-press:${NOTES}`,
			"open notes.txt",
			`false:item-press:${NOTES}`,
		]);
	});

	it.each(["Enter", "Down"] as const)("opens on %s, on its first item", async (key) => {
		const { focus, press, focused, linesOf } = await draw();
		await focus(PLAN);
		await press(key);
		expect(linesOf("file")).toEqual(["plan.md"]);
		expect(focused()).toBe("item Open");
	});

	it.each([{ filter: false }, { filter: true }])(
		"looks for no name typed on a trigger it isn't open from, with filter=$filter",
		async ({ filter }) => {
			const { click, focus, type, focused } = await draw({ filter, root: { modal: false } });
			await click(NOTES);
			await focus(PLAN);
			await type("o");
			expect(focused()).toBe(PLAN);
			await focus(NOTES);
			await type("o");
			expect(focused()).toBe(filter ? "input" : "item Open");
		},
	);

	it("goes to another trigger that is pressed, open, and back to closed on that one's press", async () => {
		const { app, click, linesOf, find, boxOf } = await draw({ root: { modal: false } });
		await click(NOTES);
		await click(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
		expect(boxOf("popup")[0]).toBe(boxOf(PLAN)[0]);
		expect(app.isOpen()).toBe(true);
		await click(PLAN);
		expect(find("popup")).toBeUndefined();
	});

	it("shows what is in its Viewport anew for another trigger", async () => {
		const { app, click, linesOf } = await draw({ root: { modal: false } });
		await click(NOTES);
		const before = app.made();
		await click(PLAN);
		expect(linesOf("viewport")).toEqual(["plan.md"]);
		expect(app.made()).toBeGreaterThan(before);
	});

	it("presses the item, of a submenu too, that a press held on a trigger ends on", async () => {
		const { log, act, mouse, boxOf, find } = await draw();
		const at = (id: string, dx = 1) => {
			const [x, y] = boxOf(id);
			return [x + dx, y] as const;
		};
		const rest = () => act(() => new Promise((resolve) => setTimeout(resolve, 250)));
		await act(() => mouse.pressDown(...at(PLAN)));
		await act(() => mouse.moveTo(...at("item Open")));
		await act(() => mouse.moveTo(...at("item Share")));
		await rest();
		await act(() => mouse.moveTo(...at("item Mail")));
		await act(() => mouse.release(...at("item Mail")));
		expect(log[1]).toBe("mail plan.md");
		expect(find("popup")).toBeUndefined();
	});

	it("opens under the mouse with a trigger's `openOnHover`, and goes along to the next", async () => {
		const { hover, linesOf } = await draw({
			openOnHover: true,
			root: { modal: false },
		});
		await hover(NOTES);
		expect(linesOf("file")).toEqual(["notes.txt"]);
		await hover(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
	});

	it("goes along with the mouse in a menubar of its triggers, once it is open", async () => {
		const { click, hover, find, linesOf } = await draw({ inMenubar: true });
		await hover(PLAN);
		expect(find("popup")).toBeUndefined();
		await click(NOTES);
		await hover(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
	});

	it("does nothing for a disabled trigger, and stays usable from the others", async () => {
		const { click, find, linesOf } = await draw({ disabled: "notes.txt" });
		await click(NOTES);
		expect(find("popup")).toBeUndefined();
		await click(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
	});

	it("opens and closes from code, for a trigger it names", async () => {
		const { log, app, act, find, linesOf, focused } = await draw();
		await act(() => app.openFor(PLAN));
		expect(app.isOpen()).toBe(true);
		expect(linesOf("file")).toEqual(["plan.md"]);
		await act(app.closeAll);
		expect(app.isOpen()).toBe(false);
		expect(find("popup")).toBeUndefined();
		expect(focused()).toBe(PLAN);
		expect(log.map((entry) => entry.split(":").slice(0, 2).join(":"))).toEqual([
			"true:imperative-action",
			"false:imperative-action",
		]);
	});

	it("starts open for the trigger of `defaultTriggerId`, and follows `triggerId`", async () => {
		const first = await draw({ root: { defaultOpen: true, defaultTriggerId: PLAN } });
		expect(first.linesOf("file")).toEqual(["plan.md"]);
		const { props, act, linesOf } = await draw({ root: { open: true, triggerId: NOTES } });
		expect(linesOf("file")).toEqual(["notes.txt"]);
		props.root = { open: true, triggerId: PLAN };
		await act();
		expect(linesOf("file")).toEqual(["plan.md"]);
	});

	it("stays open while the app takes the trigger that opened it away", async () => {
		const { props, act, click, find } = await draw({ root: { modal: false } });
		await click(PLAN);
		props.names = ["notes.txt"];
		await act();
		expect(find(PLAN)).toBeUndefined();
		await click("after");
		expect(find("popup")).toBeUndefined();
	});
});
