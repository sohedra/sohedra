import { describe, expect, it } from "vitest";

import { at, byId, classesOf, drawDesktop, shown, value } from "../../kit/kit-slider.js";

describe("The mouse on a slider", () => {
	it("takes the thumb along while the button is down, also off the slider", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.hold(byId("track"), at(25));
		await desktop.drag(byId("page"), at(60));
		expect(classesOf("root")).toContain("ui-dragging");
		await desktop.drag(byId("page"), at(300));
		await desktop.release(byId("page"), at(300));
		await desktop.drag(byId("control"), at(10));
		expect(log).toEqual(["25 track-press 0", "60 drag 0", "100 drag 0", "done 100 drag"]);
		expect(classesOf("root")).not.toContain("ui-dragging");
	});

	it("puts the user on the thumb it takes, whose keys go on", async () => {
		const { desktop } = await drawDesktop({ value: [20, 80] });
		await desktop.focus(null);
		await desktop.hold(byId("control"), at(70));
		await desktop.release(byId("control"), at(70));
		expect(desktop.focused).toBe("thumb-1");
		await desktop.press("ArrowRight");
		expect(value()).toBe("[20,71]");
	});

	it("leaves the user on the thumb that has the focus", async () => {
		const blurs: string[] = [];
		const { desktop } = await drawDesktop({
			value: 20,
			thumb: { onblur: () => void blurs.push("blur") },
		});
		await desktop.click(byId("knob-0"));
		expect(desktop.focused).toBe("thumb-0");
		expect(blurs).toEqual([]);
	});

	it("goes on to the thumb it swaps with", async () => {
		const { desktop } = await drawDesktop({ value: [20, 50], thumbCollisionBehavior: "swap" });
		await desktop.hold(byId("knob-0"), at(20));
		await desktop.drag(byId("page"), at(70));
		expect(desktop.focused).toBe("thumb-1");
		await desktop.release(byId("page"), at(70));
	});

	it("does nothing with another button", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.rightClick(byId("control"));
		await desktop.drag(byId("control"), at(50));
		expect(log).toEqual([]);
	});

	it("ends a drag whose release was outside the window with the next press", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.hold(byId("control"), at(25));
		await desktop.hold(byId("title"));
		await desktop.drag(byId("control"), at(90));
		expect(shown()).toBe("25");
		expect(log.at(-1)).toBe("done 25 track-press");
	});

	it("puts the user on the only thumb from a click on its name", async () => {
		const { desktop, rerender } = await drawDesktop({ value: 20 });
		await desktop.focus(null);
		await desktop.click(byId("title"));
		expect(desktop.focused).toBe("thumb-0");
		await rerender({ value: [20, 40] });
		await desktop.focus(null);
		await desktop.click(byId("title"));
		expect(desktop.focused).toBeNull();
	});

	it("leaves a click on a button beside its name to that button", async () => {
		const { log, desktop } = await drawDesktop({ hasHelp: true });
		await desktop.focus(null);
		await desktop.click(byId("help"));
		expect([log, desktop.focused]).toEqual([["help"], null]);
	});
});
