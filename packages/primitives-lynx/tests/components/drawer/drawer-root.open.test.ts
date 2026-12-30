import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	overlayOf,
	tap,
} from "../../kit/kit-drawer.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const closings = (log: readonly string[]) => log.filter((entry) => entry.startsWith("close "));

describe("Drawer opened", () => {
	it("comes from its trigger, and tells the app", async () => {
		const { log } = await drawPhone();
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		await later();
		expect([isShown("popup"), isShown("backdrop")]).toEqual([true, true]);
		expect(classesOf("trigger")).toContain("ui-popup-open");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("comes with the app's `open` alone, and goes with it", async () => {
		const { log, rerender } = await drawPhone({ open: false, appliesOpen: false });
		await tap("trigger");
		expect(isShown("popup")).toBe(false);
		await rerender({ open: true });
		await tap("close");
		await later();
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close close-press", "closed"]);
	});

	it("stays closed when the app cancels the opening", async () => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await tap("trigger");
		expect(isShown("popup")).toBe(false);
	});
});

describe("Drawer closed", () => {
	it.each([
		{ how: "its Close", close: () => tap("close"), reason: "close-press" },
		{ how: "a tap on its backdrop", close: () => tap("backdrop"), reason: "outside-press" },
		{ how: "a tap beside its popup", close: () => tap("viewport"), reason: "outside-press" },
		{ how: "Back", close: () => goBack(), reason: "escape-key" },
	])("goes with $how, and stays when the app cancels that", async ({ close, reason }) => {
		let isRefused = true;
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => {
				if (isRefused) {
					details.cancel();
				}
			},
		});
		await close();
		expect(isShown("popup")).toBe(true);
		isRefused = false;
		await close();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(closings(log)).toEqual([`close ${reason}`, `close ${reason}`]);
	});

	it("goes once for a swipe back on iOS, which asks several times", async () => {
		const { log } = await drawPhone({ defaultOpen: true }, "iOS");
		const overlay = overlayOf("popup");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		expect(closings(log)).toEqual(["close escape-key"]);
	});

	it("goes with Escape on a desktop, and gives the trigger the focus", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("Escape");
		await later();
		expect(closings(log)).toEqual(["close escape-key"]);
		expect(desktop.focused).toBe("trigger");
	});

	it("comes with the focus on its first control on a desktop, with `initialFocus`", async () => {
		const { desktop } = await drawDesktop({ popup: { initialFocus: true } });
		await desktop.click(byId("trigger"));
		await later();
		expect(desktop.focused).toBe("Ada");
	});

	it("goes with the app's own close()", async () => {
		const { log, api } = await drawPhone({ defaultOpen: true });
		api.root.close();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(closings(log)).toEqual(["close imperative-action"]);
	});

	it("stays on a tap outside with `disablePointerDismissal`", async () => {
		const { log } = await drawPhone({ defaultOpen: true, disablePointerDismissal: true });
		await tap("backdrop");
		await tap("viewport");
		expect(closings(log)).toEqual([]);
	});

	it("goes with a tap that also presses the page, while it isn't modal", async () => {
		const { log } = await drawPhone({ defaultOpen: true, modal: false });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
		expect(byId("viewport").attribute("event-through")).toBe(true);
		await tap("save");
		expect(log.slice(1)).toEqual(["save", "close outside-press", "closed"]);
	});

	it("lets a tap beside it through to the page while it animates out", async () => {
		await drawPhone({ defaultOpen: true });
		startTransitions();
		await tap("close");
		await later();
		for (const id of ["popup", "backdrop", "viewport"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(["ui-closed", "ui-ending-style"]));
		}
		expect(byId("viewport").attribute("event-through")).toBe(true);
		await fireEvent(byId("popup"), "transitionend");
		expect(isShown("popup")).toBe(false);
	});

	it("stays mounted until the app's unmount() when that animates it", async () => {
		const { api } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.preventUnmountOnClose(),
		});
		await tap("close");
		await later(6000);
		expect(isShown("popup")).toBe(true);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("keeps its popup on the page, hidden, with `keepMounted`", async () => {
		await drawPhone({ keepMounted: true });
		expect([isShown("popup"), isShown("viewport"), isShown("backdrop")]).toEqual([
			false,
			false,
			false,
		]);
		await tap("trigger");
		const popup = byId("popup");
		await tap("close");
		await later();
		await tap("trigger");
		expect(byId("popup")).toBe(popup);
	});

	it("leaves no timer behind as the page goes", async () => {
		const { log, unmount } = await drawPhone({ defaultOpen: true });
		log.length = 0;
		unmount();
		expect(vi.getTimerCount()).toBe(0);
		expect(log).toEqual([]);
	});
});

describe("Drawer's focus on a phone", () => {
	it("takes the screen reader in, held while it is modal, and back to the trigger", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("trigger"));
		await later();
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(true);
		await phone.tap(byId("close"));
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["reader:text", "reader:trigger"], null]);
	});

	it("opens the keyboard of the field that `initialFocus` names, and goes where `finalFocus` says", async () => {
		const { api, phone, rerender } = await drawPhone();
		await rerender({ popup: { initialFocus: () => api.name, finalFocus: false } });
		await phone.tap(byId("trigger"));
		await later();
		expect(phone.keyboard).toBe("name");
		await goBack();
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["keyboard:name"], null]);
	});
});
