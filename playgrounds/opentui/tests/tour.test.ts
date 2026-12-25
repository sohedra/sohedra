import { testRender } from "@sohedra/svelte-opentui/testing";
import { flushSync } from "svelte";
import { afterEach, expect, it } from "vitest";

import Tour from "../src/tour.svelte";

let app: Awaited<ReturnType<typeof testRender>> | undefined;
afterEach(async () => {
	await app?.dispose();
	app = undefined;
});

async function frame(): Promise<string> {
	flushSync();
	await app!.renderOnce();
	return app!.captureCharFrame();
}

it("adds a task, changes the theme and opens a dialog", async () => {
	app = await testRender(Tour, { renderer: { width: 90, height: 20 } });
	await app.mockInput.typeText("Water the plants");
	expect(await frame()).toContain("Water the plants");
	app.mockInput.pressEnter();
	const added = await frame();
	expect(added).toContain("A new task, then Enter");
	expect(added).toContain("Water the plants");

	app.mockInput.pressKey("t", { ctrl: true });
	expect(await frame()).toContain('const theme = "cold"');

	app.mockInput.pressKey("F1");
	expect(await frame()).toContain("Is this a dialog?");
	app.mockInput.pressEscape();
	await new Promise((resolve) => setTimeout(resolve, 100));
	expect(await frame()).not.toContain("Is this a dialog?");
});

it("fits a narrow terminal", async () => {
	app = await testRender(Tour, { renderer: { width: 40, height: 24 } });
	expect(await frame()).toContain("40x24");
});
