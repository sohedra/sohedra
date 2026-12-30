import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
} from "../../kit/kit-dialog.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Dialog opened from its trigger", () => {
	it("shows its popup over the page, and tells the app", async () => {
		const { log } = await drawPhone();
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		await later();
		expect([isShown("popup"), isShown("backdrop")]).toEqual([true, true]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it.each(["Enter", " "])("opens with the key %j, once while it is held", async (key) => {
		const { log, desktop } = await drawDesktop({ popup: { initialFocus: false } });
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("closes on a second tap on the trigger of one that isn't modal", async () => {
		const { log } = await drawPhone({
			modal: false,
			hasBackdrop: false,
			hasViewport: false,
			disablePointerDismissal: true,
		});
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
	});

	it("stays closed while the trigger is off", async () => {
		const { log } = await drawPhone({ trigger: { disabled: true } });
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
		expect(classesOf("trigger")).toContain("ui-disabled");
	});

	it("stays closed once the app's handler on the trigger stops the tap", async () => {
		const { log } = await drawPhone({
			trigger: { ontap: (event) => event.preventSohedraHandler() },
		});
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});
});

describe("Dialog with `open` from the app", () => {
	it("opens and closes with the prop, and tells the app only that it is done", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await rerender({ open: true });
		await later();
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["opened", "closed"]);
	});

	it("is open from the start with `defaultOpen`, and then closes by itself", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		expect(isShown("popup")).toBe(true);
		await tap("close");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["opened", "close close-press", "closed"]);
	});

	it("stays closed when the app refuses the opening, and its trigger doesn't look open", async () => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});

	it("stays as it is while the app doesn't take a change over", async () => {
		const { rerender } = await drawPhone({ open: false, appliesOpen: false });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		await rerender({ open: true });
		await tap("close");
		await tap("backdrop");
		await goBack();
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it("tells the app which part changed it, and by which event", async () => {
		const told: string[] = [];
		const { api } = await drawPhone({
			onOpenChange: (open, { trigger, event }) => {
				const { type } = event as { type: string };
				told.push(`${open} ${trigger === api.trigger} ${type}`);
			},
		});
		await tap("trigger");
		await tap("close");
		await tap("trigger");
		await goBack();
		expect(told).toEqual([
			"true true tap",
			"false true tap",
			"true true tap",
			"false true requestclose",
		]);
	});
});

describe("Dialog's actions", () => {
	it("close it from the app's other code, with a reason of their own", async () => {
		const { log, api } = await drawPhone();
		api.root.close();
		await later();
		expect(log).toEqual([]);
		await tap("trigger");
		api.root.close();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close imperative-action", "closed"]);
	});
});

describe("Dialog.Trigger", () => {
	it("keeps the app's id, by which `triggerId` finds it", async () => {
		await drawPhone({ trigger: { id: "rename" }, triggerId: "rename", open: true });
		expect(byId("trigger").attribute("id")).toBe("rename");
		expect(classesOf("trigger")).toContain("ui-popup-open");
	});
});
