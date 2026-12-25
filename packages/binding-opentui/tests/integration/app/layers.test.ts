import { BoxRenderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { flushSync, tick } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { elementOf, mount, render, unmount } from "../../../src/index.ts";
import { frameOf, start, testRenderer } from "../../helpers/app.ts";
import LayerHost from "./fixtures/layer-host.svelte";

const Layer = svelte`
	<script>
		import { onKey } from "../../../src/index.ts";
		let { log = [], name = "layer" } = $props();
		let box = $state();
		export const element = () => box;
		onKey((key) => log.push(key.name));
		$effect(() => () => log.push(name + " ended"));
	</script>
	<box bind:this={box}><text>{name}</text></box>
`;

const Host = svelte`
	<script>
		let { name = "app", rows = [name] } = $props();
		let box = $state();
		let shown = $state.raw(rows);
		export const element = () => box;
		export const show = (next) => (shown = next);
	</script>
	<box bind:this={box}>{#each shown as row (row)}<text>{row}</text>{/each}</box>
`;

it("draws a layer after the app, with the app's renderer, until it is unmounted", async () => {
	const log: string[] = [];
	const app = await start(LayerHost, { log });
	expect(await app.frame()).toBe("app\n0 presses, 30 wide");
	app.setup.mockInput.pressKey("h");
	await Promise.resolve();
	expect(await app.frame()).toBe("app");
	expect(log).toEqual(["torn down"]);
});

describe("mount without a context", () => {
	it("gives the layer the renderer of its target", async () => {
		const app = await start(Host);
		const log: string[] = [];
		const layer = mount(Layer, { target: app.exports.element(), props: { log } });
		app.setup.mockInput.pressKey("x");
		expect(await app.frame()).toBe("app\nlayer");
		await unmount(layer);
		expect(log).toEqual(["x", "layer ended"]);
	});

	it("passes on a context that has no renderer", async () => {
		const Reads = svelte`
			<script>
				import { getContext } from "svelte";
				import { useRenderer } from "../../../src/index.ts";
				const { width } = useRenderer();
			</script>
			<text>{getContext("name")} {width}</text>
		`;
		const app = await start(Host);
		mount(Reads, { target: app.exports.element(), context: new Map([["name", "given"]]) });
		expect(await app.frame()).toBe("app\ngiven 30");
	});

	it("refuses a target that no renderer shows yet, unless the context has one", async () => {
		const app = await start(svelte`
			<script>
				import { getAllContexts } from "svelte";
				import { Portal } from "../../../src/index.ts";
				let box = $state();
				let target = $state(null);
				export const waiting = () => box;
				export const show = (next) => (target = next);
				export const context = getAllContexts();
			</script>
			<Portal {target}><box bind:this={box} /></Portal>
		`);
		const target = app.exports.waiting();
		expect(() => mount(Layer, { target })).toThrow(
			expect.objectContaining({ code: "mount_off_screen" }),
		);
		mount(Layer, { target, context: app.exports.context });
		app.exports.show(elementOf(app.renderer.root));
		expect(await app.frame()).toBe("layer");
	});
});

describe("mount into an object of OpenTUI's", () => {
	it("puts the layer in one that no element made", async () => {
		const app = await start(Host);
		const box = new BoxRenderable(app.renderer, {});
		app.renderer.root.add(box);
		const log: string[] = [];
		const layer = mount(Layer, { target: box, props: { log } });
		expect(await app.frame()).toBe("app\nlayer");
		expect(box.getChildren()).toHaveLength(1);
		await unmount(layer);
		expect(box.getChildren()).toEqual([]);
		expect(log).toEqual(["layer ended"]);
	});

	it("puts it in the element whose object it is", async () => {
		const app = await start(Host);
		const element = app.exports.element();
		const layer = mount(Layer, { target: element.renderable });
		flushSync();
		expect(element.contains(layer["element"]())).toBe(true);
	});

	it("refuses one that is destroyed, and what is no object", async () => {
		const app = await start(Host);
		const box = new BoxRenderable(app.renderer, {});
		box.destroy();
		expect(() => mount(Layer, { target: box })).toThrow(
			expect.objectContaining({ code: "mount_off_screen" }),
		);
		for (const target of [null, {}]) {
			// Boundary: what an app without types may give.
			expect(() => mount(Layer, { target: target as never })).toThrow(
				expect.objectContaining({ code: "mount_target" }),
			);
		}
	});
});

describe("unmount", () => {
	it("warns of what mount did not return: the app, or its exports", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warn.mockRestore());
		const app = await start(Host);
		await unmount(app);
		await unmount(app.exports);
		expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("app.unmount()"));
		expect(await app.frame()).toBe("app");
	});

	it("does not warn of a layer that has already ended", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warn.mockRestore());
		const app = await start(Host);
		const layer = mount(Layer, { target: app.renderer.root });
		await app.unmount();
		await unmount(layer);
		await unmount(layer);
		expect(warn).not.toHaveBeenCalled();
	});
});

describe("a layer ends", () => {
	it("with its renderer", async () => {
		const { renderer } = await testRenderer();
		const app = await render(Host, { renderer });
		const log: string[] = [];
		const target = (app.exports as { element(): OpenTUIElement }).element();
		for (const name of ["first", "second"]) {
			mount(Layer, { target, props: { log, name } });
		}
		flushSync();
		renderer.destroy();
		await renderer.closed;
		expect(log).toEqual(["first ended", "second ended"]);
	});

	it("at once, when its renderer is already destroyed", async () => {
		const { renderer } = await testRenderer();
		await render(Host, { renderer });
		renderer.destroy();
		const onRemoved = vi.fn();
		const Watches = svelte`
			<script>
				let { onRemoved } = $props();
				$effect.pre(() => () => onRemoved());
			</script>
		`;
		mount(Watches, { target: renderer.root, props: { onRemoved } });
		expect(onRemoved).toHaveBeenCalledOnce();
	});

	it("with the app it is in, also a layer in a layer", async () => {
		const app = await start(Host);
		const log: string[] = [];
		const outer = mount(Layer, { target: app.exports.element(), props: { log, name: "outer" } });
		flushSync();
		mount(Layer, { target: outer["element"](), props: { log, name: "inner" } });
		mount(Layer, { target: app.renderer.root, props: { log, name: "top" } });
		expect(await app.frame()).toBe("app\nouter\ninner\ntop");
		await app.unmount();
		expect(log.toSorted()).toEqual(["inner ended", "outer ended", "top ended"]);
		expect(await app.frame()).toBe("");
		expect(app.renderer.root.getChildren()).toEqual([]);
	});

	it("not with another app of the same renderer", async () => {
		const setup = await testRenderer();
		const first = await render(Host, { renderer: setup.renderer });
		const second = await render(Host, { renderer: setup.renderer, props: { name: "second" } });
		const log: string[] = [];
		const target = (second.exports as { element(): OpenTUIElement }).element();
		mount(Layer, { target, props: { log } });
		mount(Layer, { target: setup.renderer.root, props: { log, name: "top" } });
		flushSync();
		await first.unmount();
		expect(await frameOf(setup)).toBe("second\nlayer\ntop");
		expect(log).toEqual([]);
		await second.unmount();
		expect(log).toEqual(["layer ended", "top ended"]);
	});
});

it("many layers take one listener for the renderer's end", async () => {
	const { renderer } = await testRenderer();
	const before = renderer.listenerCount("destroy");
	const app = await render(Host, { renderer });
	const target = (app.exports as { element(): OpenTUIElement }).element();
	const layers = Array.from({ length: 12 }, () => mount(Layer, { target }));
	expect(renderer.listenerCount("destroy")).toBe(before + 1);
	await Promise.all(layers.map(unmount));
	await app.unmount();
	expect(renderer.listenerCount("destroy")).toBe(before);
});

it("a layer stays when a list in its target becomes empty", async () => {
	const app = await start(Host, { rows: ["one", "two"] });
	mount(Layer, { target: app.exports.element() });
	expect(await app.frame()).toBe("one\ntwo\nlayer");
	app.exports.show([]);
	expect(await app.frame()).toBe("layer");
	app.exports.show(["again"]);
	expect(await app.frame()).toBe("layer\nagain");
});

it("a layer that fails to start leaves nothing in its target", async () => {
	const app = await start(Host);
	const Fails = svelte`<script>throw new Error("no start");</script>`;
	const target = app.exports.element();
	const { lastChild } = target;
	expect(() => mount(Fails, { target })).toThrow("no start");
	expect(target.lastChild === lastChild).toBe(true);
});

it("a layer of an app that fails to start goes with it", async () => {
	const { renderer } = await testRenderer();
	const log: string[] = [];
	const Opens = svelte`
		<script>
			import { flushSync } from "svelte";
			import { mount, useRenderer } from "@sohedra/svelte-opentui";
			let { Layer, log } = $props();
			mount(Layer, { target: useRenderer().root, props: { log } });
			throw new Error("no start");
		</script>
	`;
	await expect(render(Opens, { renderer, props: { Layer, log } })).rejects.toThrow("no start");
	await vi.waitFor(() => expect(renderer.root.getChildren()).toEqual([]));
});

it("a layer whose target is gone ends with the next app that does", async () => {
	const { renderer } = await testRenderer();
	const Holds = svelte`
		<script>
			let isShown = $state(true);
			let box;
			export const element = () => box;
			export const hide = () => (isShown = false);
		</script>
		{#if isShown}<box bind:this={box} />{/if}
	`;
	const first = await render(Holds, { renderer });
	await render(Host, { renderer });
	const exports = first.exports as { element(): OpenTUIElement; hide(): void };
	const log: string[] = [];
	mount(Layer, { target: exports.element(), props: { log } });
	flushSync();
	exports.hide();
	await tick();
	await first.unmount();
	expect(log).toEqual(["layer ended"]);
});

it("mount says when it is given no component", async () => {
	const app = await start(Host);
	// Boundary: what an import of a file that nothing compiled gives.
	const path = "./Layer.svelte" as never;
	expect(() => mount(path, { target: app.exports.element() })).toThrow(
		expect.objectContaining({ code: "not_a_component" }),
	);
});
