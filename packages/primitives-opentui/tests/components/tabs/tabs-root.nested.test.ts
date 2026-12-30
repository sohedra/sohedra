import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import TabsInPopover from "./fixtures/tabs-in-popover.svelte";

async function draw() {
	const popover = await drawEntry(TabsInPopover, {});
	await popover.click("settings");
	popover.told();
	return popover;
}

describe("tabs in a panel of others, in a popover", () => {
	it("change on their own", async () => {
		const { click, linesOf, told } = await draw();
		expect(linesOf("popup")).toEqual(["Keys Colors", "Dark Light", "Black"]);
		await click("Light");
		expect(linesOf("popup")).toEqual(["Keys Colors", "Dark Light", "White"]);
		await click("Keys");
		expect(linesOf("popup")).toEqual(["Keys Colors", "No keys"]);
		expect(told()).toEqual(["inner:Light", "outer:Keys"]);
	});

	it("keep their arrows to themselves, and Escape closes the popover", async () => {
		const { press, focused, told } = await draw();
		expect(focused()).toBe("Colors");
		await press("Tab");
		expect(focused()).toBe("Dark");
		await press("Left");
		expect(focused()).toBe("Light");
		await press("Escape");
		expect(focused()).toBe("settings");
		expect(told()).toEqual(["popover:false"]);
	});
});
