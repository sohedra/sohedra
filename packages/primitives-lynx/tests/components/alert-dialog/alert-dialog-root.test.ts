import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { byId, goBack, isShown, tap, tapCover } from "../../kit/kit-dialog.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import AlertDialogPage, { type AlertDialogPageApi } from "./fixtures/alert-dialog-page.svelte";

holdTimers();

async function draw(
	props: Partial<ComponentProps<typeof AlertDialogPage>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const api: AlertDialogPageApi = {};
	const page = await render(AlertDialogPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<AlertDialogPageApi>, ...page };
}

describe("AlertDialog.Root", () => {
	it("asks about what its trigger stands for, and closes from its Close and the app", async () => {
		const { log } = await draw();
		await tap("plan");
		expect(byId("title").text).toBe("Delete plan?");
		await tap("stay");
		expect(isShown("popup")).toBe(false);
		await later();
		await tap("notes");
		expect(byId("title").text).toBe("Delete notes?");
		await tap("delete");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual([
			"open trigger-press",
			"close close-press",
			"open trigger-press",
			"close imperative-action",
		]);
	});

	it.each([
		{ on: "its backdrop", outside: () => tap("backdrop"), props: {} },
		{ on: "its viewport", outside: () => tap("viewport"), props: {} },
		{ on: "what covers the app", outside: () => tapCover(), props: { hasBackdrop: false } },
	])("stays open on a tap on $on", async ({ outside, props }) => {
		const { log } = await draw({ ...props, defaultOpen: true });
		await outside();
		await later();
		expect([isShown("popup"), log]).toEqual([true, []]);
	});

	it("is modal and stays on a tap outside, whatever an app's own component passes on", async () => {
		// Its type has neither prop.
		const loose = { modal: false, disablePointerDismissal: false } as object;
		await draw({ ...loose, hasBackdrop: false, defaultOpen: true });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(true);
		await tapCover();
		expect(isShown("popup")).toBe(true);
	});

	it("closes on Back, unless the app cancels", async () => {
		let isRefused = true;
		const { log } = await draw({
			defaultOpen: true,
			onOpenChange: (_open, details) => {
				if (isRefused) {
					details.cancel();
				}
			},
		});
		await goBack();
		expect(isShown("popup")).toBe(true);
		isRefused = false;
		await goBack();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["close escape-key", "close escape-key"]);
	});

	it("takes the screen reader to the answer the app names, and back to the trigger", async () => {
		await draw();
		const phone = startPhone();
		await phone.tap(byId("notes"));
		await later();
		await phone.tap(byId("stay"));
		await later();
		expect(phone.moves).toEqual(["reader:stay", "reader:notes"]);
	});

	it("answers no with Enter, and closes on Escape after a click beside it", async () => {
		const { log } = await draw({}, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId("plan"));
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("stay");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("plan");
		await desktop.press("Enter");
		await later();
		await desktop.click(byId("viewport"));
		await desktop.press("Escape");
		await later();
		expect(log.filter((entry) => entry.startsWith("close"))).toEqual([
			"close close-press",
			"close escape-key",
		]);
		expect(desktop.focused).toBe("plan");
	});
});
