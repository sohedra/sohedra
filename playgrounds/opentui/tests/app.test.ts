// The playground's app on OpenTUI's test renderer, driven as a person would, by the mouse and from
// the keyboard alone.
import { createTestRenderer, type TestRendererSetup } from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";
import { flushSync } from "svelte";
import { afterEach, expect, it } from "vitest";

import App from "../src/app.svelte";

let setup: TestRendererSetup | null = null;
afterEach(async () => {
	await setup?.dispose();
	setup = null;
});

/** The frame's lines, without trailing spaces or empty lines at the end. */
async function frame(): Promise<string> {
	flushSync();
	await setup!.renderOnce();
	return setup!
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd())
		.join("\n")
		.trimEnd();
}

it("shows each component's demo, by a click or from the keyboard alone", async () => {
	setup = await createTestRenderer({ width: 70, height: 20 });
	await render(App, { renderer: setup.renderer });
	expect(await frame()).toContain("Pressed 0 times");

	await setup.mockMouse.click(2, 3);
	expect(await frame()).toContain("Svelte in the terminal, on OpenTUI.");

	// Up to Button, open it, and press its button.
	for (let i = 0; i < 3; i++) setup.mockInput.pressArrow("up");
	setup.mockInput.pressEnter();
	await frame();
	setup.mockInput.pressTab();
	setup.mockInput.pressEnter();
	expect(await frame()).toContain("Pressed 1 time");
});

it.each(["Button", "Popover", "Switch", "Tabs", "Toggle"])("draws the %s demo", async (name) => {
	setup = await createTestRenderer({ width: 70, height: 20 });
	await render(App, { renderer: setup.renderer });
	const row = (await frame()).split("\n").findIndex((line) => line.startsWith(name));
	await setup.mockMouse.click(2, row);
	expect(await frame()).toMatchSnapshot();
});
