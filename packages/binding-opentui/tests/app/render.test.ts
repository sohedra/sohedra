// `render` and what a component reads of its app: the renderer, its keys, and a lifetime that ends
// with the renderer's.

import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync, mount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { render } from "../../src/app/index.ts";
import renderer, { openTUIRenderer } from "../../src/renderer/entry.ts";
import KeyCounter from "./fixtures/key-counter.svelte";
import NoApp from "./fixtures/no-app.svelte";

let setup: TestRendererSetup | null = null;
afterEach(async () => {
	await setup?.dispose();
	setup = null;
});

async function testRenderer(): Promise<TestRendererSetup> {
	setup = await createTestRenderer({ width: 30, height: 3 });
	return setup;
}

async function frame(): Promise<string> {
	flushSync();
	await setup!.renderOnce();
	return setup!.captureCharFrame().split("\n")[0]!.trimEnd();
}

describe("render", () => {
	it("draws the component with the renderer it is given", async () => {
		const { renderer: cli } = await testRenderer();
		const app = await render(KeyCounter, { renderer: cli, props: { log: [] } });
		expect(app.renderer).toBe(cli);
		expect(await frame()).toBe("0 presses, 30 wide");
	});

	it("gives the components the renderer's keys while they are mounted", async () => {
		const { renderer: cli, mockInput } = await testRenderer();
		const listeners = cli.keyInput.listenerCount("keypress");
		const app = await render(KeyCounter, { renderer: cli, props: { log: [] } });
		mockInput.pressKey(" ");
		mockInput.pressKey("x");
		mockInput.pressKey(" ");
		expect(await frame()).toBe("2 presses, 30 wide");
		await app.unmount();
		expect(cli.keyInput.listenerCount("keypress")).toBe(listeners);
	});

	it("unmounting leaves a renderer it was given running and empty", async () => {
		const { renderer: cli } = await testRenderer();
		const log: string[] = [];
		const app = await render(KeyCounter, { renderer: cli, props: { log } });
		await app.unmount();
		await app.unmount();
		expect(log).toEqual(["torn down"]);
		expect(cli.isDestroyed).toBe(false);
		expect(cli.root.getChildren()).toEqual([]);
	});

	it("unmounts the app when its renderer is destroyed", async () => {
		const { renderer: cli } = await testRenderer();
		const log: string[] = [];
		await render(KeyCounter, { renderer: cli, props: { log } });
		cli.destroy();
		await cli.closed;
		expect(log).toEqual(["torn down"]);
	});
});

it("useRenderer outside an app that render started fails, naming where to call it", async () => {
	const { renderer: cli } = await testRenderer();
	expect(() => mount(NoApp, { target: openTUIRenderer.rootOf(cli.root), renderer })).toThrow(
		expect.objectContaining({ code: "no_renderer" }),
	);
});
