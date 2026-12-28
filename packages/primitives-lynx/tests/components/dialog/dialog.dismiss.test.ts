// What closes a dialog on Lynx: a press beside it, its Close and Back, the topmost one alone.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import DialogDemo from "./fixtures/dialog-demo.svelte";

/** The demo, what it heard, and a finger on it. */
async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { rerender } = await render(DialogDemo, { props: { log, ...props } });
	return {
		log,
		rerender,
		press: (id: string) => userEvent.tap(screen.getByTestId(id)),
		/** Android's Back, which it asks a layer with. */
		back: async () => {
			let layer = screen.getByTestId("popup");
			while (layer.tag !== "overlay") layer = layer.parent!;
			await fireEvent(layer, "requestclose");
		},
		isShown: (id: string) => screen.queryAllByTestId(id).length > 0,
	};
}

describe("Dialog", () => {
	it("opens from its trigger, and closes from its Close", async () => {
		const { log, press, isShown } = await draw();
		await press("trigger");
		expect(isShown("popup")).toBe(true);
		await press("close");
		expect(log).toEqual(["outer:true:trigger-press", "outer:false:close-press"]);
		expect(isShown("popup")).toBe(false);
	});

	it.each(["backdrop", "viewport"])("closes on a press on its %s, not on its popup", async (id) => {
		const { log, press } = await draw({ defaultOpen: true, viewport: id === "viewport" });
		await press("title");
		expect(log).toEqual([]);
		await press(id);
		expect(log).toEqual(["outer:false:outside-press"]);
	});

	it("stays open on a press beside it with `disablePointerDismissal`", async () => {
		const { log, press, back } = await draw({ defaultOpen: true, disablePointerDismissal: true });
		await press("backdrop");
		expect(log).toEqual([]);
		await back();
		expect(log).toEqual(["outer:false:escape-key"]);
	});

	it("closes one at a time, from the top", async () => {
		const { log, press, back } = await draw({ defaultOpen: true });
		await press("inner-trigger");
		await back();
		await back();
		expect(log).toEqual([
			"inner:true:trigger-press",
			"inner:false:escape-key",
			"outer:false:escape-key",
		]);
	});

	it("closes one at a time on a desktop's Escape, from the top", async () => {
		const log: string[] = [];
		await render(DialogDemo, {
			systemInfo: { platform: "macOS" },
			props: { log, defaultOpen: true },
		});
		const escape = (id: string) => fireEvent(screen.getByTestId(id), "keydown", { key: "Escape" });
		await userEvent.tap(screen.getByTestId("inner-trigger"));
		await escape("inner-close");
		await escape("inner-trigger");
		expect(log).toEqual([
			"inner:true:trigger-press",
			"inner:false:escape-key",
			"outer:false:escape-key",
		]);
	});

	it("draws a nested dialog's backdrop only when it is forced to", async () => {
		const plain = await draw({ defaultOpen: true });
		await plain.press("inner-trigger");
		expect([plain.isShown("inner-popup"), plain.isShown("inner-backdrop")]).toEqual([true, false]);
	});

	it("draws it with `forceRender`", async () => {
		const { press, isShown, log } = await draw({ defaultOpen: true, inner: { forceRender: true } });
		await press("inner-trigger");
		expect(isShown("inner-backdrop")).toBe(true);
		await press("inner-backdrop");
		expect(log).toEqual(["inner:true:trigger-press", "inner:false:outside-press"]);
	});

	it("keeps a popover inside it apart: a press on the dialog closes that alone", async () => {
		const { log, press } = await draw({ defaultOpen: true });
		await press("popover-trigger");
		await press("popover");
		await press("title");
		expect(log).toEqual(["popover:true:trigger-press", "popover:false:outside-press"]);
	});

	it("takes no press on a disabled Close", async () => {
		const { log, press } = await draw({ defaultOpen: true, cannotClose: true });
		await press("close");
		expect(log).toEqual([]);
	});

	it("leaves the page alone when it isn't modal, and closes on a press there", async () => {
		const props = { defaultOpen: true, modal: false, backdrop: false, viewport: false };
		const { log, press } = await draw(props);
		await press("page");
		expect(log).toEqual(["page", "outer:false:outside-press"]);
	});

	it("stays mounted and hidden with `keepMounted`", async () => {
		const { press } = await draw({ keepMounted: true });
		await press("trigger");
		const popup = screen.getByTestId("popup");
		await press("close");
		expect(popup.style("display")).toBe("none");
		await press("trigger");
		expect(screen.getByTestId("popup")).toBe(popup);
	});
});
