import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, stopsIn, tap } from "../../kit/kit-screen.js";
import ButtonPage from "./fixtures/button-page.svelte";

type PageProps = Partial<ComponentProps<typeof ButtonPage>>;

async function drawPhone(props: PageProps = {}) {
	const log: string[] = [];
	return { log, ...(await render(ButtonPage, { props: { log, ...props } })) };
}
async function drawDesktop(props: PageProps = {}, focused = "save") {
	const log: string[] = [];
	const page = await render(ButtonPage, {
		systemInfo: { platform: "macOS" },
		props: { log, ...props },
	});
	const desktop = startDesktop();
	await desktop.focus(byId(focused));
	return { log, desktop, ...page };
}

describe("Button", () => {
	it("hears a tap, and submits no form by itself", async () => {
		const { log } = await drawPhone();
		await tap("save");
		expect(log).toEqual(["save tap"]);
	});

	it("is pressed by a click and by a desktop's keys, once however long one is held", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("save"));
		await desktop.rightClick(byId("save"));
		for (const key of ["Enter", " ", "a"]) {
			await desktop.press(key);
			await desktop.press(key, { repeat: true });
		}
		expect(log).toEqual(["save tap", "save keydown", "save keydown"]);
	});

	it("submits its form after the app's handler, which can stop that", async () => {
		const { log, rerender } = await drawPhone({ type: "submit" });
		await tap("save");
		expect(log).toEqual(["save tap", "submit"]);
		await rerender({ ontap: (event) => event.preventSohedraHandler() });
		await tap("save");
		expect(log).toHaveLength(2);
	});

	it("keeps a press from what is around it with `oncatchtap`, by a key too", async () => {
		const { log, desktop } = await drawDesktop({}, "delete");
		await desktop.click(byId("delete"));
		await desktop.press("Enter");
		expect(log).toEqual(["delete tap", "delete keydown"]);
	});

	it("does nothing while it is off, and says so to the app and to a screen reader", async () => {
		const { log, desktop, rerender } = await drawDesktop({ disabled: true });
		await tap("save");
		expect([log, stopsIn(byId("save"))]).toEqual([[], ["Save (off) [button,disabled]"]]);
		expect(classesOf("save")).toEqual(["button", "ui-disabled"]);
		expect(byId("save").attribute("focusable")).toBe(false);
		await rerender({ disabled: false });
		expect(stopsIn(byId("save"))).toEqual(["Save [button]"]);
		await desktop.focus(byId("save"));
		await desktop.press("Enter");
		expect(log).toEqual(["save keydown"]);
	});

	it("keeps the focus with `focusableWhenDisabled` as it is turned off, but takes no press", async () => {
		const { log, desktop, rerender } = await drawDesktop({ focusableWhenDisabled: true });
		await rerender({ disabled: true });
		expect(byId("save").attribute("focusable")).toBe(true);
		await desktop.press("Enter");
		expect([desktop.focused, log]).toEqual(["save", []]);
	});
});

describe("The app's button as a part of another component", () => {
	it("is off with that part, for a press, the focus and a screen reader", async () => {
		const { log, rerender } = await drawDesktop({ isTriggerOff: true });
		for (const id of ["trigger", "close"]) {
			await tap(id);
			await fireEvent(byId(id), "keydown", { key: "Enter" });
			expect(byId(id).attribute("focusable")).toBe(false);
		}
		expect(stopsIn(byId("trigger"))).toEqual(["Share (off) [button,disabled]"]);
		expect(stopsIn(byId("close"))).toEqual(["Done (off) [button,disabled]"]);
		expect(stopsIn(byId("send"))).toEqual(["Send (off) [button,disabled]"]);
		expect(byId("send").attribute("focusable")).toBe(true);
		expect(log).toEqual([]);
		await rerender({ isTriggerOff: false });
		expect(stopsIn(byId("close"))).toEqual(["Done [button]"]);
		await tap("close");
		await tap("trigger");
		expect(log).toEqual(["popover false", "popover true", "submit"]);
	});
});
