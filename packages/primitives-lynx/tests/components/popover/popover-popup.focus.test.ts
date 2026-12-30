import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	type PopoverPageProps,
	tap,
	tapOutside,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Popover's focus as it opens on a phone", () => {
	it("takes the screen reader to its first text, and opens no keyboard for its field", async () => {
		const { phone } = await drawPhone({ hasField: true });
		await tap("trigger");
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["reader:text"], null]);
	});

	it("goes to the field that the app names, whose keyboard opens", async () => {
		const { api, phone } = await drawPhone({
			hasField: true,
			popup: { initialFocus: () => api.field },
		});
		await tap("trigger");
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["keyboard:field"], "field"]);
	});

	it("moves nowhere with `initialFocus` off", async () => {
		const { phone } = await drawPhone({ popup: { initialFocus: false } });
		await tap("trigger");
		await later();
		expect(phone.moves).toEqual([]);
	});

	it("moves nowhere for a popover that closed right away", async () => {
		const { phone } = await drawPhone({ popup: { finalFocus: false } });
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(phone.moves).toEqual([]);
	});
});

describe("Popover's focus as it opens on a desktop", () => {
	it.each([
		{ opening: "a click", props: { hasField: true }, focused: "field" },
		{ opening: "a click", props: {}, focused: "copy" },
		{ opening: "Enter", props: { hasField: true }, focused: "field" },
	])("goes to its first control after $opening: $focused", async ({ opening, props, focused }) => {
		const { desktop } = await drawDesktop(props);
		if (opening === "Enter") {
			await desktop.press("Enter");
		} else {
			await desktop.click(byId("trigger"));
		}
		await later();
		expect(desktop.focused).toBe(focused);
	});

	it("passes over a control that is disabled", async () => {
		const { desktop } = await drawDesktop({ isCopyOff: true });
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("done");
	});

	it("goes to the popup when nothing in it takes it, so that Escape still closes it", async () => {
		const { desktop } = await drawDesktop({ isCopyOff: true, hasClose: false });
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "trigger"]);
	});

	it.each([
		[
			"mouse",
			(page: Awaited<ReturnType<typeof drawDesktop>>) => page.desktop.click(byId("trigger")),
		],
		["keyboard", (page: Awaited<ReturnType<typeof drawDesktop>>) => page.desktop.press("Enter")],
	] as const)("asks `initialFocus` once, for the %s", async (input, open) => {
		const initialFocus = vi.fn(() => true);
		const page = await drawDesktop({ popup: { initialFocus } });
		await open(page);
		await later();
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith(input);
	});

	it("stays where the app's own control took it as it came", async () => {
		const { desktop } = await drawDesktop({ hasField: true });
		await desktop.press("Enter");
		await desktop.focus(byId("done"));
		await later();
		expect(desktop.focused).toBe("done");
	});
});

describe("Popover's focus once it has closed", () => {
	it.each([
		{ how: "Back", close: () => goBack() },
		{ how: "its Close", close: () => tap("done") },
		{ how: "a tap outside", close: tapOutside },
	])("takes a phone's screen reader back to the trigger after $how", async ({ close }) => {
		const { phone } = await drawPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await close();
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it.each([
		{ how: "Escape", key: "Escape" },
		{ how: "Enter on its Close", key: "Enter" },
	])("goes back to the trigger on a desktop after $how", async ({ key }) => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("done"));
		await desktop.press(key);
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "trigger"]);
	});

	it("waits for the popup to have animated out", async () => {
		const { phone } = await drawPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		startTransitions();
		await goBack();
		await later();
		expect([isShown("popup"), phone.moves]).toEqual([true, []]);
		// The longest that a popup waits for a transition whose end never comes.
		await later(5000);
		await later();
		expect([isShown("popup"), phone.moves]).toEqual([false, ["reader:trigger"]]);
	});

	it("goes to the element that the app gives, or one of a function's", async () => {
		const { api, desktop, rerender } = await drawDesktop();
		const asked = vi.fn(() => api.save);
		const popups: PopoverPageProps["popup"][] = [{ finalFocus: api.save }, { finalFocus: asked }];
		for (const popup of popups) {
			await rerender({ popup });
			await desktop.focus(byId("trigger"));
			await desktop.press("Enter");
			await later();
			await desktop.press("Escape");
			await later();
			expect(desktop.focused).toBe("save");
		}
		expect(asked).toHaveBeenCalledExactlyOnceWith("keyboard");
	});

	it("moves nowhere with `finalFocus` off", async () => {
		const { phone } = await drawPhone({ popup: { finalFocus: false } });
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await goBack();
		await later();
		expect(phone.moves).toEqual([]);
	});

	it("goes back to what had it before the app opened the popover", async () => {
		const { desktop, rerender } = await drawDesktop({ open: false });
		await desktop.focus(byId("save"));
		await rerender({ open: true });
		await later();
		expect(desktop.focused).toBe("copy");
		await rerender({ open: false });
		await later();
		expect(desktop.focused).toBe("save");
	});

	it("stays in the popup when the control that has it goes away", async () => {
		const { desktop, rerender } = await drawDesktop({ hasField: true });
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("field");
		await rerender({ hasField: false });
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "popup"]);
	});
});
