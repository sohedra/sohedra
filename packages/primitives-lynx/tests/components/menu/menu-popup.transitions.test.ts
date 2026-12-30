import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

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
const instantOf = (id: string) => classesOf(id).filter((name) => name.startsWith("ui-instant"));

describe("Menu's transitions", () => {
	it("start from a style of their own on the popup and the backdrop", async () => {
		const [popup, backdrop] = [followStates(), followStates()];
		await drawPhone({
			hasBackdrop: true,
			popup: { class: popup.class },
			backdrop: { class: backdrop.class },
		});
		await tap("trigger");
		for (const { seen } of [popup, backdrop]) {
			expect(seen[0]).toBe("starting");
			expect(seen.at(-1)).toBe("settled");
		}
		expect(classesOf("popup")).not.toContain("ui-starting-style");
	});

	it("end with a style of their own on the popup and the backdrop", async () => {
		await drawPhone({ hasBackdrop: true });
		await tap("trigger");
		startTransitions();
		await tapOutside();
		for (const id of ["popup", "backdrop"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(["ui-closed", "ui-ending-style"]));
		}
	});

	it("don't run in for a menu that is open from the start", async () => {
		const popup = followStates();
		await drawPhone({ defaultOpen: true, popup: { class: popup.class } });
		expect(popup.seen).not.toContain("starting");
	});

	it.each([
		{ how: "that opens with the menu around it", root: { defaultOpen: true } },
		{ how: "that a tap opens", root: {} },
	])("run in for a submenu $how", async ({ root }) => {
		const popup = followStates();
		const entries: AppEntry[] = [
			{ kind: "submenu", name: "Recent", entries: [], root, popup: { class: popup.class } },
		];
		await drawPhone({ entries });
		await tap("trigger");
		if (!root.defaultOpen) {
			await tap("Recent");
		}
		expect(popup.seen[0]).toBe("starting");
		expect(popup.seen.at(-1)).toBe("settled");
	});

	it("run for a tap that opens and for a tap that closes", async () => {
		await drawPhone();
		await tap("trigger");
		expect(instantOf("popup")).toEqual([]);
		startTransitions();
		await tap("New");
		expect([instantOf("popup"), instantOf("positioner")]).toEqual([[], []]);
	});

	it("run for a mouse's press", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		expect(instantOf("popup")).toEqual([]);
		startTransitions();
		await later();
		await desktop.click(byId("New"));
		expect(instantOf("popup")).toEqual([]);
	});

	it.each(["Enter", "ArrowDown"])("are skipped as %s opens and Escape closes", async (key) => {
		const { desktop } = await drawDesktop();
		await desktop.press(key);
		expect(instantOf("popup")).toEqual(["ui-instant-click"]);
		expect(instantOf("positioner")).toEqual(["ui-instant-click"]);
		startTransitions();
		await desktop.press("Escape");
		expect(classesOf("popup")).toContain("ui-closed");
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("are skipped for Back on a phone", async () => {
		await drawPhone();
		await tap("trigger");
		startTransitions();
		await goBack();
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("are skipped for a submenu's keys", async () => {
		const { desktop } = await drawDesktop({ entries: FILE_AND_MORE });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		expect(instantOf("Recent popup")).toEqual(["ui-instant-click"]);
		startTransitions();
		await desktop.press("ArrowLeft");
		expect(instantOf("Recent popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("run again for a close of the app's after a key opened it", async () => {
		const { desktop, rerender } = await drawDesktop({ open: false });
		await desktop.press("Enter");
		expect(instantOf("popup")).toEqual(["ui-instant-click"]);
		startTransitions();
		await rerender({ open: false });
		await later();
		expect(classesOf("popup")).toContain("ui-closed");
		expect(instantOf("popup")).toEqual([]);
	});
});
