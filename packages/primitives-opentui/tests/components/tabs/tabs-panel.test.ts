import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

const KEPT = ["Home", "Files"].map((name) => ({ name, panel: { keepMounted: true } }));

describe("Tabs.Panel", () => {
	it("is in the app only while its tab is active", async () => {
		const { click, find, panels } = await drawTabs();
		await click("tab Files");
		expect(panels()).toEqual(["Files"]);
		expect(find("panel Home")).toBeUndefined();
	});

	it("stays in the app with `keepMounted`, with what was typed in it, and takes no room", async () => {
		const { click, focus, type, textIn, find, panels, boxOf } = await drawTabs({ tabs: KEPT });
		await focus("input Home");
		await type("Ada");
		const top = boxOf("panel Home")[1];
		await click("tab Files");
		expect(panels()).toEqual(["Files"]);
		expect(find("panel Home")).toBeDefined();
		expect(boxOf("panel Files")[1]).toBe(top);
		await click("tab Home");
		expect(panels()).toEqual(["Home"]);
		expect(textIn("input Home")).toBe("Ada");
	});

	it("gives up the focus as it is hidden, and Tab passes it", async () => {
		const { act, app, focus, type, press, textIn, focused } = await drawTabs({
			value: "Home",
			tabs: KEPT,
		});
		await focus("input Home");
		await act(() => app.setValue("Files"));
		expect(focused()).toBeNull();
		await type("x");
		expect(textIn("input Home")).toBe("");
		await focus("tab Files");
		await press("Tab");
		expect(focused()).toBe("input Files");
	});

	it("leaves the focus where it is as another panel is hidden", async () => {
		const { act, app, focus, focused } = await drawTabs({ value: "Home", tabs: KEPT });
		await focus("after");
		await act(() => app.setValue("Files"));
		expect(focused()).toBe("after");
	});
});
