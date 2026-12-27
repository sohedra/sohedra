// Toast on Lynx: toasts by a manager, their timers, the limit, and a finger that holds them.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { Toast, type ToastProviderProps } from "../../../src/index.js";
import ToastAnchored from "./fixtures/toast-anchored.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const byId = (id: string) => screen.getByTestId(id);
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;

async function draw(
	props: Partial<ToastProviderProps> = {},
	systemInfo: { platform?: "Android" | "iOS" } = {},
) {
	const manager = Toast.createToastManager();
	const pressed: string[] = [];
	await render(ToastDemo, { systemInfo, props: { manager, pressed, timeout: 0, ...props } });
	/** Lets the fake Lynx draw what a timer or the manager changed. */
	const settle = async () => {
		flushSync();
		await fireEvent(byId("first"), "layoutchange");
	};
	const add = async (options: Parameters<typeof manager.add>[0]) => {
		const id = manager.add(options);
		await settle();
		return id;
	};
	return { manager, pressed, add, settle };
}

describe("Toast.Provider", () => {
	it("shows a toast's title, description and action, and closes it from its Close", async () => {
		const onClose = vi.fn();
		const ontap = vi.fn();
		const { add } = await draw();
		const actionProps = { children: "Undo", ontap };
		await add({ id: "a", title: "Archived", description: "1 thread", actionProps, onClose });
		expect([byId("a-title").text, byId("a-description").text]).toEqual(["Archived", "1 thread"]);
		await userEvent.tap(byId("a-action"));
		expect(ontap).toHaveBeenCalledOnce();
		await userEvent.tap(byId("a-close"));
		expect(onClose).toHaveBeenCalledOnce();
		await vi.waitFor(() => expect(isShown("a")).toBe(false));
	});

	it("draws no part for what a toast doesn't have", async () => {
		const { add } = await draw();
		await add({ id: "a", title: "Saved" });
		expect([isShown("a-title"), isShown("a-description"), isShown("a-action")]).toEqual([
			true,
			false,
			false,
		]);
	});

	it("closes a toast after its time, unless a finger holds the toasts", async () => {
		const { add, settle } = await draw({ timeout: 100 });
		await add({ id: "a", title: "Saved" });
		await fireEvent(byId("a"), "touchstart");
		expect(byId("viewport").attribute("class")).toContain("ui-expanded");
		await wait(200);
		await settle();
		await fireEvent(byId("a"), "touchend");
		expect(isShown("a")).toBe(true);
		await fireEvent(byId("second"), "touchstart");
		await wait(200);
		await settle();
		await vi.waitFor(() => expect(isShown("a")).toBe(false));
	});

	it("updates a toast, and turns a promise's into its result", async () => {
		const { manager, settle } = await draw();
		const id = manager.add({ title: "Saving" });
		manager.update(id, { title: "Saved" });
		await settle();
		expect(byId(`${id}-title`).text).toBe("Saved");
		await manager.promise(Promise.resolve(3), {
			loading: { id: "p", description: "Sending" },
			success: (count) => `${count} sent`,
			error: "Failed",
		});
		await settle();
		expect(byId("p-description").text).toBe("3 sent");
	});

	it("puts one past the limit out of reach", async () => {
		const { add } = await draw({ limit: 1 });
		await add({ id: "old", title: "Old" });
		const old = byId("old");
		await add({ id: "new", title: "New" });
		expect(old.attribute("class")).toContain("ui-limited");
		expect(old.attribute("accessibility-elements-hidden")).toBe(true);
		expect(byId("new").attribute("accessibility-elements-hidden")).toBeUndefined();
	});

	it("tells its styles of the toast's place in the stack, by its content's height", async () => {
		const { add } = await draw();
		await add({ id: "old", title: "Old" });
		await add({ id: "new", title: "New" });
		await fireEvent.layout(byId("new-content"), { left: 0, top: 0, width: 300, height: 48 });
		// The Root's own height may be the stack's.
		await fireEvent.layout(byId("new"), { left: 0, top: 0, width: 300, height: 10 });
		expect(byId("viewport").style("--toast-frontmost-height")).toBe("48px");
		expect(byId("old").style("--toast-index")).toBe("1");
		expect(byId("old").style("--toast-offset-y")).toBe("48px");
	});

	it("lies in a layer that leaves the page its focus, only while there are toasts", async () => {
		const { add, pressed } = await draw();
		await add({ id: "a", title: "Saved" });
		let layer = byId("viewport");
		while (layer.tag !== "overlay") layer = layer.parent!;
		expect([layer.attribute("visible"), layer.attribute("ignore-focus")]).toEqual([true, true]);
		await userEvent.tap(byId("first"));
		expect(pressed).toEqual(["first"]);
		await userEvent.tap(byId("a-close"));
		await vi.waitFor(() => expect(layer.attribute("visible")).toBe(false));
	});

	it("lies in the page while Android's keyboard is open, which draws a window above it", async () => {
		const { add } = await draw({}, { platform: "Android" });
		await add({ id: "a", title: "Saved" });
		const layer = () => byId("viewport").parent!;
		expect(layer().parent?.tag).toBe("overlay");
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
		expect(layer().parent?.tag).toBe("page");
		// The page below the layer has its taps, and a toast has its own.
		expect(layer().style("pointer-events")).toBe("none");
		expect(byId("a").style("pointer-events")).toBe("auto");
		await hostApp.sendEvent("keyboardstatuschanged", "off", 0);
		expect(layer().parent?.tag).toBe("overlay");
	});

	it("places an anchored toast", async () => {
		await render(ToastAnchored);
		const boxes = new Map([
			[byId("copy"), { left: 60, top: 300, width: 100, height: 40 }],
			[byId("page"), { left: 0, top: 0, width: 390, height: 844 }],
			[byId("viewport"), { left: 24, top: 200, width: 300, height: 100 }],
		]);
		const toast = { left: 0, top: 0, width: 80, height: 30 };
		hostApp.answer("boundingClientRect", (_, element) => boxes.get(element) ?? toast);
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("copy"), boxes.get(byId("copy"))!);
		await fireEvent.layout(byId("positioner"), toast);
		// Above the button and centered on it, from where the viewport is.
		expect(byId("positioner")).toHaveStyle({ top: "70px", left: "46px", opacity: "1" });
	});
});
