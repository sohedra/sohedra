import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	cover,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	overlayOf,
	tap,
	tapCover,
	type DialogPageProps,
} from "../../kit/kit-dialog.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** Nothing of the dialog over the page but its popup. */
const BARE: DialogPageProps = { hasBackdrop: false, hasViewport: false };
const closings = (log: readonly string[]) => log.filter((entry) => entry.startsWith("close "));

describe("Dialog.Close", () => {
	it("closes the dialog", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		await tap("close");
		expect(isShown("popup")).toBe(false);
		expect(closings(log)).toEqual(["close close-press"]);
	});

	it.each(["Enter", " "])("closes it with the key %j", async (key) => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.focus(byId("close"));
		await desktop.press(key);
		expect(closings(log)).toEqual(["close close-press"]);
	});

	it("does nothing while it is off, and says so", async () => {
		const { log } = await drawPhone({ defaultOpen: true, close: { disabled: true } });
		await tap("close");
		expect([isShown("popup"), closings(log)]).toEqual([true, []]);
		expect(classesOf("close")).toContain("ui-disabled");
		expect(byId("close").attribute("accessibility-traits")).toBe("button,disabled");
	});

	it("leaves it open once the app's handler stops the tap", async () => {
		await drawPhone({
			defaultOpen: true,
			close: { ontap: (event) => event.preventSohedraHandler() },
		});
		await tap("close");
		expect(isShown("popup")).toBe(true);
	});
});

describe("A tap outside a dialog", () => {
	it.each([
		{ on: "the backdrop", id: "backdrop", props: { hasViewport: false } },
		{ on: "the viewport around the popup", id: "viewport", props: {} },
	])("closes it on $on, and a tap in the popup doesn't", async ({ id, props }) => {
		const { log } = await drawPhone({ ...props, defaultOpen: true });
		for (const inside of ["title", "popup", "name", "apply"]) {
			await tap(inside);
		}
		expect(closings(log)).toEqual([]);
		await tap(id);
		expect(closings(log)).toEqual(["close outside-press"]);
	});

	it("closes a modal one that draws no backdrop, whose layer covers the whole screen", async () => {
		const { log } = await drawPhone({ ...BARE, defaultOpen: true });
		// The longer side of a screen of 390 by 844, however the phone turns.
		expect(cover()).toHaveStyle({ width: "844px", height: "844px" });
		await tapCover();
		expect(closings(log)).toEqual(["close outside-press"]);
	});

	it.each([false, "trap-focus"] as const)(
		"presses what it lands on and closes one with modal=%s",
		async (modal) => {
			const { log } = await drawPhone({ hasBackdrop: false, modal, defaultOpen: true });
			await later();
			expect(cover()).toBeUndefined();
			// The popup takes its own taps, and what is around it lets them through.
			const isLetThrough = ["portal", "viewport", "popup"].map((id) =>
				byId(id).attribute("event-through"),
			);
			expect(isLetThrough).toEqual([true, true, false]);
			await tap("save");
			expect(log).toEqual(["opened", "save", "close outside-press", "closed"]);
		},
	);

	it("presses the page and closes it once the app lets the user around it", async () => {
		const { log, rerender } = await drawPhone({ hasViewport: false, defaultOpen: true });
		await rerender({ modal: "trap-focus", hasBackdrop: false });
		await tap("save");
		expect(log.slice(1)).toEqual(["save", "close outside-press", "closed"]);
	});

	it("leaves it open with `disablePointerDismissal`, but not Back", async () => {
		const { log } = await drawPhone({ defaultOpen: true, disablePointerDismissal: true });
		await tap("backdrop");
		await tap("viewport");
		expect(closings(log)).toEqual([]);
		await goBack();
		expect(closings(log)).toEqual(["close escape-key"]);
	});

	it("leaves it open when the app cancels that, and only that", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => {
				if (details.reason === "outside-press") {
					details.cancel();
				}
			},
		});
		await tap("backdrop");
		expect(isShown("popup")).toBe(true);
		await tap("close");
		expect(isShown("popup")).toBe(false);
		expect(closings(log)).toEqual(["close outside-press", "close close-press"]);
	});

	it("goes through the viewport to the page once the dialog is on its way out", async () => {
		await drawPhone({ defaultOpen: true, onOpenChange: (_, d) => d.preventUnmountOnClose() });
		expect(byId("viewport").attribute("event-through")).toBe(false);
		expect(cover()).toBeDefined();
		await tap("close");
		expect(byId("viewport").attribute("event-through")).toBe(true);
		expect(cover()).toBeUndefined();
	});
});

describe("Back on a phone", () => {
	it("closes the dialog, and the next Back is the page's", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		const overlay = overlayOf("popup");
		await goBack();
		await later();
		expect(closings(log)).toEqual(["close escape-key"]);
		expect(overlay).not.toBeOnTheScreen();
	});

	it("leaves it open when the app cancels, and asks again on the next one", async () => {
		let isRefused = true;
		const { log } = await drawPhone({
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
		expect(closings(log)).toEqual(["close escape-key", "close escape-key"]);
	});

	it("is a swipe on iOS, which closes it once however often iOS asks", async () => {
		const { log } = await drawPhone({ defaultOpen: true }, "iOS");
		const overlay = overlayOf("popup");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		expect(closings(log)).toEqual(["close escape-key"]);
	});
});

describe("Escape on a desktop", () => {
	it.each(["trigger", "popup", "name", "apply", "note"])(
		"closes the dialog with the focus on %s",
		async (id) => {
			const { log, desktop } = await drawDesktop({ defaultOpen: true });
			await desktop.focus(byId(id));
			await desktop.press("Escape");
			expect(closings(log)).toEqual(["close escape-key"]);
		},
	);

	it("closes it after a click that took the focus from everything", async () => {
		const { log, desktop } = await drawDesktop({
			defaultOpen: true,
			disablePointerDismissal: true,
		});
		await desktop.click(byId("backdrop"));
		expect(desktop.focused).toBeNull();
		await desktop.press("Escape");
		expect(closings(log)).toEqual(["close escape-key"]);
	});

	it("leaves it open when the app cancels", async () => {
		const { desktop } = await drawDesktop({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await desktop.press("Escape");
		expect(isShown("popup")).toBe(true);
	});
});

describe("Focus that leaves a dialog on a desktop", () => {
	it("closes one that isn't modal, and stays where it went", async () => {
		const { log, desktop } = await drawDesktop({ ...BARE, modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("save"));
		await later();
		expect(closings(log)).toEqual(["close focus-out"]);
		expect(desktop.focused).toBe("save");
	});

	it.each([
		{ how: "that is modal", props: { modal: true } },
		{ how: "that keeps the focus", props: { modal: "trap-focus" } },
		{
			how: "with `disablePointerDismissal`",
			props: { modal: false, disablePointerDismissal: true },
		},
	] as const)("leaves one open $how", async ({ props }) => {
		const { log, desktop } = await drawDesktop({ ...BARE, ...props });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("save"));
		await later();
		expect(closings(log)).toEqual([]);
	});
});
