import { createTimeline, engine } from "@opentui/core";
import type { CliRenderer } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync, mount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { rootOf } from "../../../src/elements/element-tree.ts";
import renderer from "../../../src/elements/renderer.ts";
import { render } from "../../../src/index.ts";
import { testRenderer as anotherRenderer } from "../../helpers/app.ts";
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
	expect(() => mount(NoApp, { target: rootOf(cli.root), renderer })).toThrow(
		expect.objectContaining({ code: "no_renderer" }),
	);
});

it("timelines of the default engine play on an app's renderer", async () => {
	const { renderer: cli } = await testRenderer();
	await render(KeyCounter, { renderer: cli, props: { log: [] } });
	const target = { x: 0 };
	createTimeline({ duration: 10 }).add(target, { x: 10, duration: 10 });
	await setup!.renderOnce();
	await vi.waitFor(async () => {
		await setup!.renderOnce();
		expect(target.x).toBe(10);
	});
	engine.clear();
});

it("makes the props from the renderer, when they are a function", async () => {
	const { renderer } = await testRenderer();
	const Shows = svelte`<script>let { width } = $props();</script><text>{width}</text>`;
	await render(Shows, { renderer, props: (cli: CliRenderer) => ({ width: cli.width }) });
	expect(await frame()).toBe("30");
});

it("starts nothing when the function of the props throws", async () => {
	const { renderer } = await testRenderer();
	const Shows = svelte`<text>shown</text>`;
	const props = (): never => {
		throw new Error("no props");
	};
	await expect(render(Shows, { renderer, props })).rejects.toThrow("no props");
	expect(renderer.root.getChildren()).toEqual([]);
});

it("leaves the timelines of OpenTUI's own createTimeline with the first app, then the next", async () => {
	const App = svelte`<text>app</text>`;
	const [first, second] = [await anotherRenderer(), await anotherRenderer()];
	const app = await render(App, { renderer: first.renderer });
	await render(App, { renderer: second.renderer });
	expect(engine["renderer"] === first.renderer).toBe(true);
	await app.unmount();
	expect(engine["renderer"] === second.renderer).toBe(true);
});
