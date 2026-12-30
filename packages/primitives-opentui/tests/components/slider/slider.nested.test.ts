import type { ScrollBoxRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import SliderPlaced from "./fixtures/slider-placed.svelte";

describe.each(["popover", "dialog"] as const)("Slider in a %s", (around) => {
	it("leaves it open when a drag is let go outside", async () => {
		const { hold, moveTo, letGo, told, linesOf } = await drawEntry(SliderPlaced, { around });
		await hold("control", { dx: 5 });
		await moveTo("control", { dx: 30, dy: 9 });
		await letGo("control", { dx: 30, dy: 9 });
		expect(told()).toEqual(["commit 100"]);
		expect(linesOf("popup")).not.toBeNull();
	});

	it("steps with its keys, and lets Escape close the popup once", async () => {
		const { focus, press, told, linesOf } = await drawEntry(SliderPlaced, { around });
		await focus("thumb");
		await press("Left");
		await press("Escape");
		expect(told()).toEqual(["commit 49", "open false:escape-key"]);
		expect(linesOf("popup")).toBeNull();
	});
});

describe.each(["toolbar", "menu"] as const)("Slider in a %s", (around) => {
	it("steps with the arrows, Home and End, which move nothing else", async () => {
		const { focus, press, focused, told } = await drawEntry(SliderPlaced, { around });
		await focus("thumb");
		for (const key of ["Up", "Down", "Home", "End"] as const) {
			await press(key);
			expect(focused()).toBe("thumb");
		}
		expect(told()).toEqual(["commit 51", "commit 50", "commit 0", "commit 100"]);
	});
});

describe("Slider in a page that scrolls", () => {
	it("is pressed where it is drawn then, and the page stays", async () => {
		const { act, find, hold, moveTo, told, letGo, focused } = await drawEntry(SliderPlaced, {
			around: "scrollbox",
		});
		const page = find("page") as ScrollBoxRenderable;
		await act(() => page.scrollTo(6));
		await hold("control", { dy: 3 });
		await moveTo("control", { dy: 1 });
		await letGo("control", { dy: 1 });
		expect(told()).toEqual(["commit 90"]);
		expect(focused()).toBe("thumb");
		expect(page.scrollTop).toBe(6);
	});
});
