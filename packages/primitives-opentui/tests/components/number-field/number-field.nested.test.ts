import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import NumberFieldInPopup from "./fixtures/number-field-in-popup.svelte";

describe.each(["popover", "dialog"] as const)("NumberField in a %s", (around) => {
	it("leaves it open when a drag or a held button is let go outside", async () => {
		const { hold, moveTo, letGo, told, linesOf } = await drawEntry(NumberFieldInPopup, { around });
		await hold("area");
		await moveTo("area", { dx: 30 });
		await letGo("area", { dx: 30 });
		await hold("less");
		await moveTo("less", { dx: 30 });
		await letGo("less", { dx: 30 });
		expect(told()).toEqual(["commit 35", "commit 34"]);
		expect(linesOf("popup")).not.toBeNull();
	});

	it("steps with its keys, and lets Escape close the popup once", async () => {
		const { focus, press, told, linesOf } = await drawEntry(NumberFieldInPopup, { around });
		await focus("input");
		await press("Up");
		await press("Escape");
		expect(told()).toEqual(["commit 6", "open false:escape-key"]);
		expect(linesOf("popup")).toBeNull();
	});
});
