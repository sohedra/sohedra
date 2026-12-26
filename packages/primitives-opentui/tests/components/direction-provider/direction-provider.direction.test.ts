// What useDirection reads in the terminal: `ltr` outside a DirectionProvider and without a
// direction, else the provider's; tabs are laid out and moved between by it, and a popover places
// its logical sides by it.
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";
import DirectionProviderParts from "./fixtures/direction-provider-parts.svelte";
import DirectionProviderProbe from "./fixtures/direction-provider-probe.svelte";

/** The frame's rows once a popup in it is placed, without trailing spaces. */
async function rows(setup: TestRendererSetup): Promise<string[]> {
	for (let i = 0; i < 3; i++) {
		flushSync();
		await setup.renderOnce();
	}
	return setup
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd());
}

describe("DirectionProvider", () => {
	it("defaults useDirection to ltr outside a provider", async () => {
		expect((await rows(await drawn(DirectionProviderProbe, {})))[0]).toBe("ltr");
	});

	it("defaults to ltr without a direction", async () => {
		expect((await rows(await drawn(DirectionProviderDemo, {})))[0]).toBe("ltr");
	});

	it("provides its direction, and follows it when it changes", async () => {
		const setup = await drawn(DirectionProviderDemo, { direction: "rtl" });
		expect((await rows(setup))[0]).toBe("rtl");
		await setup.mockMouse.click(0, 0);
		expect((await rows(setup))[0]).toBe("ltr");
	});
});

describe("DirectionProvider around Tabs.List", () => {
	it("draws the first tab on the right, and moves on with the left arrow", async () => {
		const setup = await drawn(DirectionProviderParts, { direction: "rtl" });
		expect((await rows(setup))[0]).toBe("  Two One");
		setup.renderer.root.findDescendantById("one")!.focus();
		setup.mockInput.pressArrow("left");
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("two");
	});

	it("moves the indicator with its tab when the direction changes", async () => {
		const setup = await drawn(DirectionProviderParts, { direction: "ltr" });
		expect((await rows(setup)).slice(0, 2)).toEqual(["One Two", "^^^"]);
		await setup.mockMouse.click(0, 7);
		expect((await rows(setup)).slice(0, 2)).toEqual(["  Two One", "      ^^^"]);
	});

	it("keeps the user's flexDirection", async () => {
		const props = { direction: "rtl", flexDirection: "row" } as const;
		expect((await rows(await drawn(DirectionProviderParts, props)))[0]).toBe("One Two");
	});
});

describe("DirectionProvider around Popover.Positioner", () => {
	it("places inline-end on the right left to right", async () => {
		const setup = await drawn(DirectionProviderParts, { direction: "ltr" });
		expect((await rows(setup))[2]).toBe("          Openpop");
	});

	it("places inline-end on the left right to left", async () => {
		const setup = await drawn(DirectionProviderParts, { direction: "rtl" });
		expect((await rows(setup))[2]).toBe("       popOpen");
	});

	it("places again when the direction changes while open", async () => {
		const setup = await drawn(DirectionProviderParts, { direction: "ltr" });
		await rows(setup);
		await setup.mockMouse.click(0, 7);
		expect((await rows(setup))[2]).toBe("       popOpen");
	});
});
