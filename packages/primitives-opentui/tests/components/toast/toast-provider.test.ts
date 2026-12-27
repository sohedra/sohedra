// Toast in the terminal: toasts by a manager, their timers, the limit, the mouse and F6.
import { describe, expect, it, vi } from "vitest";

import { Toast, type ToastProviderProps } from "../../../src/index.js";
import { drawnText } from "../../kit/kit-app.js";
import ToastAnchored from "./fixtures/toast-anchored.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Partial<ToastProviderProps> & { place?: { bottom: number } } = {}) {
	const manager = Toast.createToastManager();
	const pressed: string[] = [];
	const { setup, frame } = await drawnText(ToastDemo, { manager, pressed, timeout: 0, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	return {
		manager,
		pressed,
		frame,
		keys,
		mouse,
		focused,
		find,
		add: async (options: Parameters<typeof manager.add>[0]) => {
			manager.add(options);
			await frame();
		},
		press: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			await frame();
			await frame();
		},
		isShown: (id: string) => find(id)?.visible === true,
	};
}

describe("Toast.Provider", () => {
	it("shows a toast's title, description and action, and closes it from its Close", async () => {
		const onClose = vi.fn();
		const onPress = vi.fn();
		const { add, press, isShown, frame } = await draw();
		const actionProps = { children: "Undo", onPress };
		await add({ id: "a", title: "Archived", description: "1 thread", actionProps, onClose });
		expect((await frame()).split("\n").slice(10)).toEqual(
			["Archived", "1 thread", "Undo", "x"].map((line) => " ".repeat(40) + line),
		);
		await press("a-action");
		expect(onPress).toHaveBeenCalledOnce();
		await press("a-close");
		expect(onClose).toHaveBeenCalledOnce();
		expect(isShown("a")).toBe(false);
	});

	it("closes a toast after its time, unless the mouse is on the toasts", async () => {
		const { add, mouse, isShown, frame } = await draw({ timeout: 100 });
		await add({ id: "a", title: "Saved" });
		await mouse.moveTo(42, 10);
		await wait(200);
		await frame();
		expect(isShown("a")).toBe(true);
		await mouse.moveTo(2, 1);
		await wait(200);
		await frame();
		await frame();
		expect(isShown("a")).toBe(false);
	});

	it("updates a toast, and turns a promise's into its result", async () => {
		const { manager, frame } = await draw();
		const id = manager.add({ title: "Saving" });
		manager.update(id, { title: "Saved" });
		expect(await frame()).toContain("Saved");
		await manager.promise(Promise.resolve(3), {
			loading: "Sending",
			success: (count) => `${count} sent`,
			error: "Failed",
		});
		expect(await frame()).toContain("3 sent");
	});

	it("hides one past the limit until there is room", async () => {
		const { add, isShown, press } = await draw({ limit: 1 });
		await add({ id: "old", title: "Old" });
		await add({ id: "new", title: "New" });
		expect([isShown("old"), isShown("new")]).toEqual([false, true]);
		await press("new-close");
		expect(isShown("old")).toBe(true);
	});

	it("takes focus with F6 and gives it back, with Shift+Tab too", async () => {
		const { add, find, focused, keys } = await draw();
		await add({ id: "a", title: "Saved" });
		find("second")!.focus();
		const f6 = () => keys.pressKey("F6");
		expect(await focused(f6)).toBe("viewport");
		expect(await focused(() => keys.pressTab())).toBe("a");
		expect(await focused(f6)).toBe("second");
		await focused(f6);
		expect(await focused(() => keys.pressTab({ shift: true }))).toBe("second");
	});

	it("moves focus to the next toast as Escape closes one, and back after the last", async () => {
		const { add, find, focused, keys, frame } = await draw();
		await add({ id: "old", title: "Old" });
		await add({ id: "new", title: "New" });
		find("first")!.focus();
		await focused(() => keys.pressKey("F6"));
		expect(await focused(() => keys.pressTab())).toBe("new");
		const escape = async () => {
			keys.pressEscape();
			await wait(60);
			await frame();
			return focused();
		};
		expect(await escape()).toBe("old");
		expect(await escape()).toBe("first");
	});

	it("closes the toast on Escape from a button in it", async () => {
		const { add, find, focused, keys, frame, isShown } = await draw();
		await add({ id: "a", title: "Saved" });
		find("a-close")!.focus();
		await focused();
		keys.pressEscape();
		await wait(60);
		await frame();
		await frame();
		expect(isShown("a")).toBe(false);
	});

	it("takes focus with F6 from an app where nothing had it, and lets it go again", async () => {
		const { add, focused, keys } = await draw();
		await add({ id: "a", title: "Saved" });
		const f6 = () => keys.pressKey("F6");
		expect(await focused(f6)).toBe("viewport");
		expect(await focused(() => keys.pressTab())).toBe("a");
		expect(await focused(f6)).toBeNull();
	});

	it("goes on with the timers of the rest once the mouse closed one and is off them", async () => {
		const { add, isShown, press, mouse, frame, find } = await draw({ timeout: 100 });
		await add({ id: "old", title: "Old" });
		await add({ id: "new", title: "New" });
		const { x, y } = find("old-close")!;
		await mouse.moveTo(x, y);
		await press("old-close");
		await wait(200);
		await frame();
		await frame();
		expect([isShown("old"), isShown("new")]).toEqual([false, false]);
	});

	it("lies at the bottom of the screen", async () => {
		const { add, frame } = await draw({ place: { bottom: 0 } });
		await add({ id: "a", title: "Saved" });
		const lines = (await frame()).split("\n");
		expect(lines).toHaveLength(24);
		expect(lines[22]).toBe(" ".repeat(40) + "Saved");
	});

	it("gives focus back after a press on a toast's Close", async () => {
		const { add, find, focused, press } = await draw();
		await add({ id: "a", title: "Saved" });
		find("first")!.focus();
		await focused();
		await press("a-close");
		expect(await focused()).toBe("first");
	});

	it("leaves the app its presses beside a toast", async () => {
		const { add, press, pressed } = await draw();
		await add({ id: "a", title: "Saved" });
		await press("first");
		expect(pressed).toEqual(["first"]);
	});

	it("places an anchored toast against its anchor", async () => {
		const { frame } = await drawnText(ToastAnchored, {});
		await frame();
		expect((await frame()).split("\n").slice(3, 5)).toEqual(["      Copied", "    Copy"]);
	});
});
