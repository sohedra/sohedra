// `mount` and `unmount`: a layer drawn into an element of a running app, with the contexts it is
// given, and taken away again.

import { createTestRenderer } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { expect, it, onTestFinished } from "vitest";

import { render } from "../../src/app/index.ts";
import LayerHost from "./fixtures/layer-host.svelte";

it("draws a layer after the app, with the app's renderer, until it is unmounted", async () => {
	const setup = await createTestRenderer({ width: 30, height: 3 });
	onTestFinished(() => setup.dispose());
	const log: string[] = [];
	await render(LayerHost, { renderer: setup.renderer, props: { log } });
	const frame = async () => {
		flushSync();
		await setup.renderOnce();
		return setup
			.captureCharFrame()
			.split("\n")
			.slice(0, 2)
			.map((line) => line.trimEnd());
	};
	expect(await frame()).toEqual(["app", "0 presses, 30 wide"]);
	setup.mockInput.pressKey("h");
	await Promise.resolve();
	expect(await frame()).toEqual(["app", ""]);
	expect(log).toEqual(["torn down"]);
});
