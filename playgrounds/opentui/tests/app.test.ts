// The playground's app on OpenTUI's test renderer, driven as a person would: a click, the arrows
// and Enter move through the tabs, through the terminal's Platform into core's stores and back.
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

it("switches tabs by a click, the arrows and Enter", async () => {
	setup = await createTestRenderer({ width: 60, height: 8 });
	await render(App, { renderer: setup.renderer });
	expect(await frame()).toContain("[Overview]");
	expect(await frame()).toContain("Svelte in the terminal, on OpenTUI.");

	await setup.mockMouse.click(26, 1);
	expect(await frame()).toContain("[Mouse]");
	expect(await frame()).toContain("A click opens a tab.");

	setup.mockInput.pressArrow("left");
	flushSync();
	setup.mockInput.pressEnter();
	expect(await frame()).toContain("[Keys]");
	expect(await frame()).toContain("Arrows move between tabs; Enter or Space opens one.");
});
