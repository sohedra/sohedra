import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { PopoverCloseProps } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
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
	tapOutside,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Popover's ways to close", () => {
	it("closes on a tap outside it, which the page hears too", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		await tap("save");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "save", "close outside-press", "closed"]);
	});

	it.each(["popup", "title", "description", "copy", "arrow"])(
		"stays open for a tap on the %s",
		async (id) => {
			await drawPhone({ defaultOpen: true });
			await tap(id);
			await later();
			expect(isShown("popup")).toBe(true);
		},
	);

	it.each([false, true])(
		"closes on a tap on the app's backdrop, which keeps it from the page (modal: %s)",
		async (modal) => {
			const { log } = await drawPhone({ hasBackdrop: true, modal });
			await tap("trigger");
			expect(byId("backdrop")).toHaveStyle({ width: "844px", height: "844px" });
			expect(byId("backdrop").attribute("event-through")).toBe(false);
			await tap("backdrop");
			await later();
			expect([isShown("popup"), log.slice(2)]).toEqual([false, ["close outside-press", "closed"]]);
		},
	);

	it("closes on Android's Back, and leaves the next one to the page", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		const overlay = overlayOf("popup");
		await goBack();
		await later();
		expect(overlay).not.toBeOnTheScreen();
		expect(log.slice(2)).toEqual(["close escape-key", "closed"]);
	});

	it("closes on Escape, wherever the focus is", async () => {
		const { log, desktop } = await drawDesktop();
		for (const place of ["copy", "trigger"]) {
			await desktop.press("Enter");
			await later();
			await desktop.focus(byId(place));
			await desktop.press("Escape");
			await later();
			expect(isShown("popup")).toBe(false);
		}
		expect(log.filter((entry) => entry.startsWith("close "))).toEqual([
			"close escape-key",
			"close escape-key",
		]);
	});

	it("closes on Escape with the focus nowhere, whose keys the page hears", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.focus(null);
		await fireEvent(byId("page").parent!, "keydown", { key: "Escape" });
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("closes from its Close", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		await tap("done");
		await later();
		expect([isShown("popup"), log.slice(2)]).toEqual([false, ["close close-press", "closed"]]);
	});

	it.each([
		{ how: "is disabled", close: { disabled: true } },
		{
			how: "has a handler of the app's that keeps it open",
			close: { ontap: (event) => event.preventSohedraHandler() } satisfies PopoverCloseProps,
		},
	])("stays open for a tap on a Close that $how", async ({ close }) => {
		const { log } = await drawPhone({ defaultOpen: true, close });
		await tap("done");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened"]]);
	});

	it("closes through close(), which does nothing while it is closed", async () => {
		const { log, api } = await drawPhone();
		api.root.close();
		await later();
		expect(log).toEqual([]);
		await tap("trigger");
		api.root.close();
		await later();
		expect([isShown("popup"), log.slice(2)]).toEqual([
			false,
			["close imperative-action", "closed"],
		]);
	});

	it.each([
		{ how: "a tap outside", reason: "outside-press", close: tapOutside },
		{ how: "Back", reason: "escape-key", close: () => goBack() },
		{ how: "its Close", reason: "close-press", close: () => tap("done") },
		{ how: "its trigger", reason: "trigger-press", close: () => tap("trigger") },
	])("stays open when the app refuses $how", async ({ reason, close }) => {
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await close();
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened", `close ${reason}`]]);
	});

	it("closes once for a tap that comes while it is on its way out", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		startTransitions();
		await tapOutside();
		await tapOutside();
		await goBack();
		expect(isShown("popup")).toBe(true);
		expect(log.slice(2)).toEqual(["close outside-press"]);
	});

	it("opens again from its trigger while it is on its way out", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		await later();
		startTransitions();
		await tapOutside();
		await tap("trigger");
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect([isShown("popup"), classesOf("popup").includes("ui-open")]).toEqual([true, true]);
		expect(log).not.toContain("closed");
	});
});

describe("Popover on a desktop, as the focus leaves it", () => {
	it("closes for a click on a text field outside, which keeps the focus", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("note"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "note"]);
		expect(log.slice(2)).toEqual(["close outside-press", "closed"]);
	});

	it("closes once the app moves the focus away", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("save"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "save"]);
		expect(log.slice(2)).toEqual(["close focus-out", "closed"]);
	});

	it("stays open as the focus goes from one of its controls to another, and to the trigger", async () => {
		const { desktop } = await drawDesktop({ hasField: true });
		await desktop.press("Enter");
		await later();
		for (const id of ["field", "copy", "done", "trigger"]) {
			await desktop.focus(byId(id));
			await later();
			expect([isShown("popup"), desktop.focused]).toEqual([true, id]);
		}
	});

	it("keeps the focus while it is modal", async () => {
		const { desktop } = await drawDesktop({ modal: true });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("save"));
		await later();
		expect(isShown("popup")).toBe(true);
	});
});

describe("A modal Popover", () => {
	it("covers the page, whose buttons then hear no tap", async () => {
		await drawPhone({ modal: true });
		await tap("trigger");
		// The longer side of a screen of 390 by 844, however the phone turns.
		expect(cover()).toHaveStyle({ width: "844px", height: "844px", left: "0", top: "0" });
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("leaves the page its taps once it is on its way out", async () => {
		await drawPhone({ modal: true });
		await tap("trigger");
		startTransitions();
		await tapOutside();
		await later();
		expect([isShown("popup"), cover()]).toEqual([true, undefined]);
	});

	it.each([false, "trap-focus"] as const)(
		"leaves the page its taps with modal %j",
		async (modal) => {
			await drawPhone({ modal });
			await tap("trigger");
			expect(cover()).toBeUndefined();
			// The layer around the popup lets them through.
			expect(byId("portal").attribute("event-through")).toBe(true);
		},
	);

	it.each([
		{ modal: true, hasClose: true, isHeld: true },
		{ modal: "trap-focus", hasClose: true, isHeld: true },
		{ modal: true, hasClose: false, isHeld: undefined },
		{ modal: false, hasClose: true, isHeld: undefined },
	] as const)(
		"keeps a screen reader in it only with a way out (modal: $modal, Close: $hasClose)",
		async ({ isHeld, ...props }) => {
			await drawPhone({ defaultOpen: true, ...props });
			expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(isHeld);
		},
	);

	it("lets the screen reader go once it closes, before it has animated out", async () => {
		await drawPhone({ modal: true });
		await tap("trigger");
		startTransitions();
		await tap("done");
		expect(isShown("popup")).toBe(true);
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
	});
});
