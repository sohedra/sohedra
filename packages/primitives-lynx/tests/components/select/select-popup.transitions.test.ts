import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawOwned,
	drawPhone,
	goBack,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** The classes an element has had since, such as one that it shows for a frame. */
function followClasses() {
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

describe("Select's transitions", () => {
	it("start from a style of their own on the popup and the backdrop", async () => {
		const [popup, backdrop] = [followClasses(), followClasses()];
		await drawPhone({
			hasBackdrop: true,
			popup: { class: popup.class },
			backdrop: { class: backdrop.class },
		});
		popup.seen.length = 0;
		backdrop.seen.length = 0;
		await tap("trigger");
		expect(popup.seen[0]).toBe("starting");
		expect(popup.seen.at(-1)).toBe("settled");
		expect(backdrop.seen[0]).toBe("starting");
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

	it("run for a check that is kept mounted, in and out", async () => {
		const check = followClasses();
		await drawPhone({
			multiple: true,
			defaultOpen: true,
			options: [{ value: "red", label: "Red" }],
			check: { keepMounted: true, class: check.class },
		});
		check.seen.length = 0;
		await tap("Red");
		expect(check.seen[0]).toBe("starting");
		expect(classesOf("Red-check")).not.toContain("ui-starting-style");
		startTransitions();
		await tap("Red");
		expect(classesOf("Red-check")).toContain("ui-ending-style");
		await fireEvent(byId("Red-check"), "transitionend");
		expect(classesOf("Red-check")).not.toContain("ui-ending-style");
	});

	it("run for a tap that opens and for a tap that closes", async () => {
		await drawPhone();
		await tap("trigger");
		expect(instantOf("popup")).toEqual([]);
		startTransitions();
		await tap("Red");
		expect(instantOf("popup")).toEqual([]);
		expect(instantOf("positioner")).toEqual([]);
	});

	it("are skipped for a key that opens and for a key that takes an item", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		expect(instantOf("popup")).toEqual(["ui-instant-click"]);
		expect(instantOf("positioner")).toEqual(["ui-instant-click"]);
		startTransitions();
		await desktop.press("Enter");
		expect(classesOf("popup")).toContain("ui-closed");
		expect(instantOf("popup")).toEqual(["ui-instant-click"]);
	});

	it("are skipped for Back on a phone", async () => {
		await drawPhone();
		await tap("trigger");
		startTransitions();
		await goBack();
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
		expect(instantOf("positioner")).toEqual(["ui-instant-dismiss"]);
	});

	it("are skipped for Escape on a desktop", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		startTransitions();
		await desktop.press("Escape");
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("are skipped too when the app applies the close itself", async () => {
		await drawOwned({ startsOpen: true, applies: "later" });
		startTransitions();
		await goBack();
		await later();
		expect(classesOf("popup")).toContain("ui-closed");
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("run again once the app opens the popup on its way out", async () => {
		const { api } = await drawOwned({ startsOpen: true });
		startTransitions();
		await goBack();
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
		api.setOpen(true);
		await later();
		expect(classesOf("popup")).toContain("ui-open");
		expect(instantOf("popup")).toEqual([]);
	});

	it("run for a close of the app's after a key opened it", async () => {
		const { api } = await drawOwned({}, "macOS");
		await fireEvent(byId("trigger"), "keydown", { key: "Enter" });
		expect(instantOf("popup")).toEqual(["ui-instant-click"]);
		startTransitions();
		api.setOpen(false);
		await later();
		expect(classesOf("popup")).toContain("ui-closed");
		expect(instantOf("popup")).toEqual([]);
	});
});
