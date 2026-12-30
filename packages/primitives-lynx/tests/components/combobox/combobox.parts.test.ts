import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { byId, classesOf, drawDesktop, drawPhone, tap, type } from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxOwnParts from "./fixtures/combobox-own-parts.svelte";

holdTimers();

describe("Combobox's parts", () => {
	it("say whether the popup is open, and whether the list is empty", async () => {
		await drawPhone({ hasBackdrop: true });
		await tap("input");
		const inPopup = ["backdrop", "positioner", "popup", "arrow"];
		for (const part of inPopup) {
			expect(classesOf(part)).toContain("ui-open");
		}
		await type("x");
		for (const part of ["positioner", "popup", "list"]) {
			expect(classesOf(part)).toContain("ui-empty");
		}
		startTransitions();
		await tap("save");
		await later();
		for (const part of inPopup) {
			expect(classesOf(part)).toContain("ui-closed");
			expect(classesOf(part)).not.toContain("ui-open");
		}
	});

	it.each([
		{ how: "a key", key: "Enter", isInstant: true },
		{ how: "a click", key: null, isInstant: false },
	])("say whether to skip the transition, after $how: $isInstant", async ({ key, isInstant }) => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await later();
		startTransitions();
		await (key ? desktop.press(key) : desktop.click(byId("Berlin")));
		expect(classesOf("popup")).toContain("ui-closed");
		expect(classesOf("popup").includes("ui-instant-click")).toBe(isInstant);
	});

	it("say on the group and the trigger that there is no value", async () => {
		await drawPhone();
		expect(classesOf("group")).toContain("ui-placeholder");
		await tap("input");
		await tap("Berlin");
		await later();
		expect(classesOf("group")).not.toContain("ui-placeholder");
	});

	it("give the app's snippets their state, which follows a choice", async () => {
		await render(ComboboxOwnParts);
		expect([byId("trigger").text, byId("icon").text]).toEqual(["closed, empty", "+"]);
		await tap("trigger");
		expect([byId("trigger").text, byId("Small").text]).toEqual(["open, empty", "Small"]);
		await tap("Small");
		await later();
		expect(byId("trigger").text).toBe("closed, chosen");
		await tap("trigger");
		expect(byId("Small").text).toBe("Small, yours");
	});

	it("may be the app's own elements, which get all that a part does", async () => {
		await render(ComboboxOwnParts, { props: { isRendered: true } });
		await tap("trigger");
		expect(byId("Large").tag).toBe("text");
		await tap("Large");
		await later();
		expect(byId("trigger").text).toBe("closed, chosen");
	});

	it("draw an arrow down as the icon without the app's own", async () => {
		await drawPhone();
		expect(byId("icon").text).toBe("▼");
	});
});
