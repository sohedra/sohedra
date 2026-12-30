import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawPhone,
	goBack,
	isShown,
	PAGE,
	POPUP,
	tap,
	tapOutside,
	TRIGGER,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import PopoverOwnParts from "./fixtures/popover-own-parts.svelte";

holdTimers();

describe("Popover's parts", () => {
	it("say whether the popover is open", async () => {
		await drawPhone({ hasBackdrop: true });
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
		await tap("trigger");
		expect(classesOf("trigger")).toEqual(expect.arrayContaining(["ui-popup-open", "ui-pressed"]));
		const inPopup = ["backdrop", "positioner", "popup", "arrow"];
		expect(inPopup.filter((id) => classesOf(id).includes("ui-open"))).toEqual(inPopup);
		startTransitions();
		await tapOutside();
		expect(inPopup.filter((id) => classesOf(id).includes("ui-closed"))).toEqual(inPopup);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});

	it("say of the trigger that the app opened the popover, not a press", async () => {
		await drawPhone({ defaultOpen: true });
		expect(classesOf("trigger")).toContain("ui-popup-open");
		expect(classesOf("trigger")).not.toContain("ui-pressed");
	});

	it("are the app's own buttons, which give and take a press once", async () => {
		const log: string[] = [];
		await render(PopoverOwnParts, { props: { log } });
		expect(byId("trigger").text).toBe("Share ▼");
		await tap("trigger");
		expect([byId("trigger").text, byId("side").text]).toEqual(["Share ▲", "bottom"]);
		expect([byId("title").tag, byId("title").text]).toEqual(["text", "Share"]);
		await tap("done");
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["done"]]);
	});

	it("are the app's own buttons for a desktop's keys too", async () => {
		const log: string[] = [];
		await render(PopoverOwnParts, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("done");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), log, desktop.focused]).toEqual([false, ["done"], "trigger"]);
	});

	it("leave a button in a Close its own tap, when that keeps it", async () => {
		const log: string[] = [];
		await render(PopoverOwnParts, { props: { log } });
		await tap("trigger");
		await tap("undo");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["undo"]]);
		await tap("row");
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("run the app's own handlers beside the popover's", async () => {
		const heard: string[] = [];
		const hears = (name: string) => () => void heard.push(name);
		await drawPhone({
			trigger: { onlayoutchange: hears("trigger") },
			positioner: { onlayoutchange: hears("positioner") },
			arrow: { onlayoutchange: hears("arrow") },
			popup: { ontransitionend: hears("popup"), ontap: hears("tap") },
		});
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("trigger"), TRIGGER);
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), POPUP);
		await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
		expect(byId("positioner")).toHaveStyle({ top: "348px", opacity: "1" });
		await tap("copy");
		startTransitions();
		await goBack();
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect(heard).toEqual(["trigger", "positioner", "arrow", "tap", "popup"]);
		expect(isShown("popup")).toBe(false);
	});

	it("give the title and the description the app's id, over their own", async () => {
		await drawPhone({ defaultOpen: true, title: { id: "own title" } });
		expect(byId("title").attribute("id")).toBe("own title");
		expect(byId("description").attribute("id")).toMatch(/./);
	});

	it("give the trigger the app's id", async () => {
		const { rerender } = await drawPhone({ trigger: { id: "share" } });
		expect(byId("trigger").attribute("id")).toBe("share");
		await rerender({ trigger: { id: "own" } });
		expect(byId("trigger").attribute("id")).toBe("own");
		await tap("trigger");
		expect(classesOf("trigger")).toContain("ui-popup-open");
	});
});
