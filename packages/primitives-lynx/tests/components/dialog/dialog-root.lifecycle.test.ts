import { fireEvent, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { DialogRootChangeEventDetails } from "../../../src/index.js";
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
	tapCover,
} from "../../kit/kit-dialog.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** Has the app keep the popup as it closes, to animate it by itself. */
const keepsPopup = (open: boolean, details: DialogRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};
const finishes = (log: readonly string[]) => log.filter((entry) => entry === "closed").length;

/** The states of its transition an element has been in since. */
function followStates() {
	const seen: string[] = [];
	return {
		seen,
		class: ({ transitionStatus }: { transitionStatus?: string | undefined }) => {
			seen.push(transitionStatus ?? "settled");
			return "popup";
		},
	};
}

describe("Dialog's opening and closing", () => {
	it("starts from a style of its own on the popup, the backdrop and the viewport", async () => {
		const parts = [followStates(), followStates(), followStates()] as const;
		await drawPhone({
			popup: { class: parts[0].class },
			backdrop: { class: parts[1].class },
			viewport: { class: parts[2].class },
		});
		await tap("trigger");
		for (const { seen } of parts) {
			expect(seen[0]).toBe("starting");
			expect(seen.at(-1)).toBe("settled");
		}
	});

	it("starts settled for a dialog that is open from the start", async () => {
		const popup = followStates();
		await drawPhone({ defaultOpen: true, popup: { class: popup.class } });
		expect(popup.seen).not.toContain("starting");
	});

	it("tells that it is open once its transition in has ended", async () => {
		const { log } = await drawPhone();
		startTransitions();
		await tap("trigger");
		await later();
		expect(log).toEqual(["open trigger-press"]);
		await fireEvent(byId("popup"), "transitionend");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("stays on the screen until its transition out has ended", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		startTransitions();
		await tap("close");
		await later();
		for (const id of ["popup", "backdrop", "viewport"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(["ui-closed", "ui-ending-style"]));
		}
		expect(finishes(log)).toBe(0);
		await fireEvent(byId("popup"), "transitionend");
		expect([isShown("popup"), isShown("backdrop")]).toEqual([false, false]);
		expect(finishes(log)).toBe(1);
	});

	it("tells only of the close when that comes before it was open", async () => {
		const { log } = await drawPhone();
		startTransitions();
		await tap("trigger");
		await tap("close");
		await fireEvent(byId("popup"), "transitionend");
		await later(6000);
		expect(log).toEqual(["open trigger-press", "close close-press", "closed"]);
	});

	it("closes once for two taps on Close, and opens again on its way out", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		startTransitions();
		await tap("close");
		await tap("close");
		await tap("backdrop");
		expect(log.filter((entry) => entry.startsWith("close "))).toEqual(["close close-press"]);
		await tap("trigger");
		await later(6000);
		expect(classesOf("popup")).toContain("ui-open");
		expect(finishes(log)).toBe(0);
	});

	it("leaves nothing over the page once it is gone", async () => {
		await drawPhone({ defaultOpen: true });
		const overlay = overlayOf("popup");
		await tap("close");
		await later();
		expect(overlay).not.toBeOnTheScreen();
	});

	it("leaves the page open, without telling the app or keeping a timer", async () => {
		const { log, desktop, unmount } = await drawDesktop();
		await desktop.press("Enter");
		log.length = 0;
		unmount();
		expect(vi.getTimerCount()).toBe(0);
		expect(log).toEqual([]);
	});
});

describe("Dialog.Portal with `keepMounted`", () => {
	it("keeps the closed popup on the page, hidden, with what the user typed", async () => {
		const { log } = await drawPhone({ keepMounted: true });
		expect([isShown("backdrop"), isShown("viewport")]).toEqual([false, false]);
		await tap("trigger");
		await userEvent.type(byId("name"), "plan");
		await tap("close");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
		await tap("trigger");
		expect(byId("name").text).toBe("plan");
	});

	it("keeps a popup without a viewport hidden too", async () => {
		await drawPhone({ keepMounted: true, hasViewport: false });
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
	});

	it("takes neither a tap nor Back from the page while it is closed", async () => {
		await drawPhone({ keepMounted: true });
		await tap("trigger");
		const overlay = overlayOf("popup");
		const covers = cover();
		await tap("close");
		await later();
		expect(overlay.attribute("visible")).toBe(false);
		expect(covers).not.toBeOnTheScreen();
		await tap("trigger");
		await tapCover();
		expect(isShown("popup")).toBe(false);
	});
});

describe("Dialog's popup kept by the app", () => {
	it("stays mounted until unmount(), which finishes the close once", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		await tap("close");
		await later(6000);
		expect(isShown("popup")).toBe(true);
		expect(classesOf("popup")).toContain("ui-closed");
		expect(finishes(log)).toBe(0);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
		api.root.unmount();
		await later();
		expect(finishes(log)).toBe(1);
	});

	it("doesn't go with unmount() while it is open", async () => {
		const { api } = await drawPhone();
		await tap("trigger");
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(true);
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
	});
});
