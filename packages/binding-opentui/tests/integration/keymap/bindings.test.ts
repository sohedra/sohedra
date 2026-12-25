import { KEYMAP_EXTENSION_CONTEXT } from "@opentui/keymap";
import type { CommandEntry } from "@opentui/keymap";
import { formatCommandBindings } from "@opentui/keymap/extras";
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { render } from "../../../src/index.ts";
import { start, testRenderer } from "../../helpers/app.ts";
import { startKeymap } from "./keymap-app.ts";
import type { KeymapApp } from "./keymap-app.ts";

/** Counts how often a component gives the keymap a layer. */
function countReplacements(keymap: KeymapApp["keymap"]): { count: number } {
	const { layers } = keymap[KEYMAP_EXTENSION_CONTEXT]();
	const { replaceLayer } = layers;
	const replacements = { count: 0 };
	layers.replaceLayer = (slot, layer) => {
		replacements.count += 1;
		return replaceLayer(slot, layer);
	};
	return replacements;
}

function commandNames(keymap: KeymapApp["keymap"]): string[] {
	return keymap.getCommands({ visibility: "registered" }).map(({ name }) => name);
}

const Layer = svelte`
	<script>
		import { useBindings } from "../../../src/keymap/index.ts";
		let { layer } = $props();
		useBindings(() => layer);
	</script>
	<text>layer</text>
`;

describe("setKeymap and useKeymap", () => {
	it("give a component the keymap of one above it, also when another takes its place", async () => {
		const Child = svelte`
			<script>
				import { useKeymap } from "../../../src/keymap/index.ts";
				export const keymap = useKeymap();
			</script>
		`;
		const Root = svelte`
			<script>
				import { setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, Child } = $props();
				let other = $state.raw();
				let child;
				setKeymap(() => other ?? keymap);
				export const use = (next) => (other = next);
				export const inChild = () => child.keymap;
			</script>
			<Child bind:this={child} />
		`;
		const app = await startKeymap(Root, { props: { Child } });
		const inChild = app.exports.inChild();
		expect(inChild.current === app.keymap).toBe(true);
		const other = createDefaultOpenTuiKeymap(app.renderer);
		app.exports.use(other);
		expect(inChild.current === other).toBe(true);
	});

	it("say what to do when no component gave a keymap", async () => {
		await expect(start(Layer, { layer: {} })).rejects.toThrow(
			expect.objectContaining({
				code: "no_keymap",
				message: expect.stringContaining("setKeymap(() => keymap)"),
			}),
		);
	});

	it("work with a keymap the component makes", async () => {
		const App = svelte`
			<script>
				import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui";
				import { useRenderer } from "../../../src/index.ts";
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let presses = $state(0);
				setKeymap(createDefaultOpenTuiKeymap(useRenderer()));
				useBindings(() => ({ bindings: [{ key: "x", cmd: () => void (presses += 1) }] }));
			</script>
			<text>{presses} presses</text>
		`;
		const app = await start(App);
		app.setup.mockInput.pressKey("x");
		expect(await app.frame()).toBe("1 presses");
	});

	it("move the layers when another keymap takes the place", async () => {
		const Root = svelte`
			<script>
				import { setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, Layer, layer } = $props();
				let other = $state.raw();
				setKeymap(() => other ?? keymap);
				export const use = (next) => (other = next);
			</script>
			<Layer {layer} />
		`;
		const layer = { commands: [{ name: "probe", run() {} }] };
		const app = await startKeymap(Root, { props: { Layer, layer } });
		const other = createDefaultOpenTuiKeymap(app.renderer);
		expect(commandNames(app.keymap)).toEqual(["probe"]);
		app.exports.use(other);
		flushSync();
		expect([commandNames(app.keymap), commandNames(other)]).toEqual([[], ["probe"]]);
		await app.unmount();
		expect(commandNames(other)).toEqual([]);
	});

	it("move each layer of an attachment that is on several elements", async () => {
		const Rows = svelte`
			<script>
				import { keymapLayer, setKeymap } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				let other = $state.raw();
				setKeymap(() => other ?? keymap);
				const keys = keymapLayer(() => ({ commands: [{ name: "row", run() {} }] }));
				export const use = (next) => (other = next);
			</script>
			{#each [0, 1] as row (row)}<box focusable {@attach keys} />{/each}
		`;
		const app = await startKeymap(Rows);
		const other = createDefaultOpenTuiKeymap(app.renderer);
		expect(commandNames(app.keymap)).toEqual(["row", "row"]);
		app.exports.use(other);
		flushSync();
		expect([commandNames(app.keymap), commandNames(other)]).toEqual([[], ["row", "row"]]);
	});

	it("keep the order of the layers when another keymap takes the place, and when it goes", async () => {
		const Nested = svelte`
			<script>
				import { useBindings } from "../../../src/keymap/index.ts";
				let { name, log, children } = $props();
				useBindings(() => ({ bindings: [{ key: "x", cmd: () => void log(name) }] }));
			</script>
			{@render children?.()}
		`;
		const Root = svelte`
			<script>
				import { setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, Nested, log } = $props();
				let other = $state.raw();
				let isAsking = $state(false);
				setKeymap(() => other ?? keymap);
				export const use = (next) => (other = next);
				export const ask = () => (isAsking = true);
			</script>
			<Nested name="screen" {log}>
				<Nested name="dialog" {log}>
					{#if isAsking}<Nested name="question" {log} />{/if}
				</Nested>
			</Nested>
		`;
		const heard: string[] = [];
		const props = { Nested, log: (name: string) => heard.push(name) };
		const app = await startKeymap(Root, { props });
		const press = (): void => {
			flushSync();
			app.press("x");
		};
		press();
		app.exports.use(createDefaultOpenTuiKeymap(app.renderer));
		press();
		app.exports.ask();
		press();
		app.exports.use(undefined);
		press();
		expect(heard).toEqual(["dialog", "dialog", "question", "question"]);
	});
});

describe("useBindings", () => {
	it("registers a layer while the component is mounted", async () => {
		const Root = svelte`
			<script>
				import { setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, Layer, layer } = $props();
				let isShown = $state(true);
				setKeymap(keymap);
				export const hide = () => (isShown = false);
			</script>
			{#if isShown}<Layer {layer} />{/if}
		`;
		const calls: string[] = [];
		const layer = {
			commands: [{ name: "global", run: () => void calls.push("global") }],
			bindings: [{ key: "x", cmd: "global" }],
		};
		const app = await startKeymap(Root, { props: { Layer, layer } });
		app.press("x");
		expect(calls).toEqual(["global"]);
		app.exports.hide();
		flushSync();
		app.press("x");
		expect(calls).toEqual(["global"]);
		expect(commandNames(app.keymap)).toEqual([]);
	});

	it("leaves the layer alone when other state changes", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, count } = $props();
				let tick = $state(0);
				setKeymap(keymap);
				export const replacements = count(keymap);
				export const next = () => (tick += 1);
				useBindings(() => ({ commands: [{ name: "probe", run() {} }] }));
			</script>
			<text>{tick}</text>
		`;
		const app = await startKeymap(App, { props: { count: countReplacements } });
		expect(app.exports.replacements.count).toBe(1);
		app.exports.next();
		expect(await app.frame()).toBe("1");
		expect(app.exports.replacements.count).toBe(1);
	});

	it("follows the state its function reads, and stays in its place", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				let key = $state("x");
				let enabled = $state(true);
				setKeymap(keymap);
				export const bind = (next) => (key = next);
				export const enable = (next) => (enabled = next);
				useBindings(() => ({ enabled, bindings: [{ key, cmd: () => void calls.push("first") }] }));
				useBindings(() => ({ bindings: [{ key: "y", cmd: () => void calls.push("second") }] }));
			</script>
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls } });
		app.press("x");
		expect(calls.splice(0)).toEqual(["first"]);
		app.exports.bind("y");
		flushSync();
		app.press("x");
		app.press("y");
		expect(calls.splice(0)).toEqual(["second"]);
		app.exports.bind("z");
		app.exports.enable(false);
		flushSync();
		app.press("z");
		expect(calls.splice(0)).toEqual([]);
		app.exports.enable(true);
		flushSync();
		app.press("z");
		expect(calls).toEqual(["first"]);
	});

	it("puts the layer of an inner component over the outer one's", async () => {
		const Root = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, Layer, layer, calls } = $props();
				setKeymap(keymap);
				useBindings(() => ({ bindings: [{ key: "x", cmd: () => void calls.push("outer") }] }));
			</script>
			<Layer {layer} />
		`;
		const calls: string[] = [];
		const layer = { bindings: [{ key: "x", cmd: () => void calls.push("inner") }] };
		const app = await startKeymap(Root, { props: { Layer, layer, calls } });
		app.press("x");
		expect(calls).toEqual(["inner"]);
	});

	it("does not follow the state that a listener of the keymap reads", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings, useKeymap } from "../../../src/keymap/index.ts";
				let { keymap, onlayer, onstate } = $props();
				let key = $state("x");
				let other = $state(0);
				setKeymap(keymap);
				export const bind = (next) => (key = next);
				export const change = () => (other += 1);
				useBindings(() => {
					onlayer();
					return { bindings: [{ key, cmd: () => {} }] };
				});
				useKeymap().current.on("state", () => onstate(other));
			</script>
		`;
		const states: number[] = [];
		let layers = 0;
		const app = await startKeymap(App, {
			props: { onlayer: () => (layers += 1), onstate: (other: number) => states.push(other) },
		});
		app.exports.bind("y");
		flushSync();
		expect(states).toEqual([0, 0]);
		const before = layers;
		app.exports.change();
		flushSync();
		expect(layers).toBe(before);
	});

	it.each(["proxies", "copies"])("follows fields inside $state, given as %s", async (given) => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings, useKeymapSelector } from "../../../src/keymap/index.ts";
				let { keymap, calls, given, label } = $props();
				export const store = $state({
					command: { name: "save", title: "one", run: () => void calls.push("one") },
					keys: [{ key: "x", cmd: "save" }],
				});
				setKeymap(keymap);
				useBindings(() =>
					given === "proxies"
						? { commands: [store.command], bindings: store.keys }
						: { commands: [{ ...store.command }], bindings: store.keys.map((each) => ({ ...each })) },
				);
				const labels = useKeymapSelector((keymap) => keymap.getCommandEntries().map(label));
			</script>
			<text>{labels.current.join(" ")}</text>
		`;
		const calls: string[] = [];
		const label = ({ command, bindings }: CommandEntry): string =>
			`${String(command["title"])}:${formatCommandBindings(bindings) ?? ""}`;
		const app = await startKeymap(App, { props: { calls, given, label } });
		expect(await app.frame()).toBe("one:x");
		const { store } = app.exports;
		store.command.title = "two";
		store.keys[0].key = "z";
		expect(await app.frame()).toBe("two:z");
		store.command.run = () => void calls.push("two");
		flushSync();
		app.press("z");
		expect(calls).toEqual(["two"]);
	});

	it("follows a $state object that two commands share", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				export const group = $state({ title: "one" });
				setKeymap(keymap);
				useBindings(() => {
					const menu = { group };
					return { commands: ["cut", "copy"].map((name) => ({ name, menu, run() {} })) };
				});
			</script>
		`;
		const app = await startKeymap(App);
		app.exports.group.title = "two";
		flushSync();
		const menus = app.keymap.getCommands().map((command) => command["menu"]);
		expect(menus).toEqual([{ group: { title: "two" } }, { group: { title: "two" } }]);
		app.exports.group.title = "three";
		expect(menus).toEqual([{ group: { title: "two" } }, { group: { title: "two" } }]);
	});

	it("takes a layer whose data points back at itself", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, command } = $props();
				setKeymap(keymap);
				useBindings(() => ({ commands: [command] }));
			</script>
		`;
		const command = { name: "probe", run() {}, menu: { items: [] as unknown[] } };
		command.menu.items.push(command.menu);
		const app = await startKeymap(App, { props: { command } });
		expect(app.keymap.getCommands()[0]?.["menu"]).toBe(command.menu);
	});

	it("keeps a pending sequence when its function runs again to the same layer", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, command } = $props();
				let tick = $state(0);
				setKeymap(keymap);
				export const next = () => (tick += 1);
				useBindings(() => {
					void tick;
					return { commands: [command], bindings: [{ key: "dd", cmd: "delete" }] };
				});
			</script>
		`;
		const command = { name: "delete", run() {}, menu: { order: 1 } };
		const app = await startKeymap(App, { props: { command } });
		app.press("d");
		app.exports.next();
		flushSync();
		expect(app.pending()).toBe("d");
	});

	it("binds a key's release", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				setKeymap(keymap);
				useBindings(() => ({
					commands: [
						{ name: "release", run: () => void calls.push("release") },
						{ name: "press", run: () => void calls.push("press") },
					],
					bindings: [
						{ key: "a", cmd: "release", event: "release" },
						{ key: "b", cmd: "press" },
					],
				}));
				const keys = useActiveKeys();
			</script>
			<text>Active: {keys.current.map((key) => key.stroke.name).join(",")}</text>
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls }, renderer: { kittyKeyboard: true } });
		expect(await app.frame()).toBe("Active: b");
		app.press("a");
		expect(calls).toEqual([]);
		app.renderer.stdin.emit("data", Buffer.from("\u001B[97;1:3u"));
		expect(calls).toEqual(["release"]);
		app.press("b");
		expect(calls).toEqual(["release", "press"]);
	});

	it.each([false, true])(
		"lets a command mount a component with bindings, with flushSync %s",
		async (sync) => {
			const App = svelte`
				<script>
					import { flushSync } from "svelte";
					import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
					let { keymap, Layer, layer, sync } = $props();
					let isOpen = $state(false);
					setKeymap(keymap);
					const open = () => {
						isOpen = true;
						if (sync) flushSync();
					};
					useBindings(() => ({ bindings: [{ key: "o", cmd: open }] }));
				</script>
				{#if isOpen}<Layer {layer} />{/if}
			`;
			const calls: string[] = [];
			const layer = { bindings: [{ key: "i", cmd: () => void calls.push("inside") }] };
			const app = await startKeymap(App, { props: { Layer, layer, sync } });
			await app.step("o");
			app.press("i");
			expect(calls).toEqual(["inside"]);
		},
	);

	it("runs its commands from the keymap", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings, useKeymap } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				let saved = $state("nothing");
				setKeymap(keymap);
				useBindings(() => ({
					commands: [{ name: "save", run: ({ payload }) => void (saved = payload) }],
				}));
				const keymapNow = useKeymap();
				export const save = (payload) => keymapNow.current.dispatchCommand("save", { payload });
			</script>
			<text>{saved}</text>
		`;
		const app = await startKeymap(App);
		app.exports.save("all");
		expect(await app.frame()).toBe("all");
	});

	it("starts on a renderer that has just been destroyed", async () => {
		const Root = svelte`
			<script>
				import { setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				setKeymap(() => keymap);
				useBindings(() => ({ bindings: [{ key: "d", cmd: () => {} }] }));
				const keys = useActiveKeys();
			</script>
			<text>{keys.current.length}</text>
		`;
		const { renderer } = await testRenderer();
		const keymap = createDefaultOpenTuiKeymap(renderer);
		renderer.destroy();
		await expect(render(Root, { renderer, props: { keymap } })).resolves.toBeDefined();
	});

	it("goes quietly with the renderer", async () => {
		const Root = svelte`
			<script>
				import { setKeymap, useBindings, usePendingSequence } from "../../../src/keymap/index.ts";
				let { keymap, seen } = $props();
				let element = $state.raw();
				setKeymap(keymap);
				useBindings(() => ({ target: element, bindings: [{ key: "dd", cmd: () => {} }] }));
				const pending = usePendingSequence();
				$effect(() => () => seen.push(pending.current.length));
			</script>
			<box bind:this={element} focusable focused><text>{pending.current.length}</text></box>
		`;
		const seen: number[] = [];
		const app = await startKeymap(Root, { props: { seen } });
		await app.step("d");
		app.renderer.destroy();
		await app.unmount();
		expect(seen).toEqual([1]);
	});
});

describe("useBindings with a target", () => {
	const TwoBoxes = svelte`
		<script>
			import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
			let { keymap, calls, targetMode } = $props();
			let focused = $state("first");
			let target = $state.raw();
			setKeymap(keymap);
			export const focus = (next) => (focused = next);
			useBindings(() => ({ target, targetMode, bindings: [{ key: "x", cmd: () => void calls.push("x") }] }));
		</script>
		<box bind:this={target} focusable focused={focused === "first"}>
			<box focusable focused={focused === "inside"} />
		</box>
		<box focusable focused={focused === "second"} />
	`;

	it.each([
		[undefined, ["x", "x"]],
		["focus-within", ["x", "x"]],
		["focus", ["x"]],
	])("works while the focus is there, by targetMode %s", async (targetMode, expected) => {
		const calls: string[] = [];
		const app = await startKeymap(TwoBoxes, { props: { calls, targetMode } });
		app.press("x");
		for (const next of ["inside", "second"]) {
			app.exports.focus(next);
			flushSync();
			app.press("x");
		}
		expect(calls).toEqual(expected);
	});

	it("follows bind:this to another element, and waits while there is none", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				let shown = $state("none");
				let target = $state.raw();
				setKeymap(keymap);
				export const show = (next) => (shown = next);
				useBindings(() => ({ target, bindings: [{ key: "x", cmd: () => void calls.push(shown) }] }));
			</script>
			{#if shown === "first"}
				<box bind:this={target} focusable focused />
			{:else if shown === "second"}
				<box bind:this={target} focusable focused />
			{/if}
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls } });
		for (const next of ["none", "first", "second", "none"]) {
			app.exports.show(next);
			await app.frame();
			app.press("x");
		}
		expect(calls).toEqual(["first", "second"]);
	});

	it("begins to work when an element that was off the screen comes on it, and again", async () => {
		const App = svelte`
			<script>
				import { Portal } from "../../../src/index.ts";
				import { keymapLayer, setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				let place = $state.raw(null);
				let target = $state.raw();
				setKeymap(keymap);
				export const show = (next) => (place = next);
				export const element = () => target;
				useBindings(() => ({ target, bindings: [{ key: "x", cmd: () => void calls.push("x") }] }));
				const keys = keymapLayer(() => ({ bindings: [{ key: "y", cmd: () => void calls.push("y") }] }));
			</script>
			<Portal target={place}><box bind:this={target} focusable {@attach keys} /></Portal>
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls } });
		const press = async (): Promise<string[]> => {
			app.exports.element().focus();
			await app.frame();
			app.press("x");
			app.press("y");
			return calls.splice(0);
		};
		expect(await press()).toEqual([]);
		app.exports.show(app.renderer.root);
		await app.frame();
		expect(await press()).toEqual(["x", "y"]);
		app.exports.show(null);
		expect(await press()).toEqual([]);

		app.exports.show(app.renderer.root);
		await app.frame();
		expect(await press()).toEqual(["x", "y"]);
	});

	it("takes a renderable", async () => {
		const App = svelte`
			<script>
				import { useRenderer } from "../../../src/index.ts";
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				const { root } = useRenderer();
				setKeymap(keymap);
				useBindings(() => ({ target: root, bindings: [{ key: "x", cmd: () => void calls.push("x") }] }));
			</script>
			<box focusable focused />
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls } });
		app.press("x");
		expect(calls).toEqual(["x"]);
	});

	it("rejects a targetMode without a target", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				setKeymap(keymap);
				useBindings(() => ({ targetMode: "focus", bindings: [] }));
			</script>
		`;
		const { renderer } = await testRenderer();
		const keymap = createDefaultOpenTuiKeymap(renderer);
		await expect(startKeymap(App, { props: { keymap } })).rejects.toThrow(
			expect.objectContaining({
				code: "keymap_target",
				message: expect.stringContaining('targetMode "focus" and no target'),
			}),
		);
	});
});

describe("keymapLayer", () => {
	it("gives an element keys that follow state, while it is there", async () => {
		const App = svelte`
			<script>
				import { keymapLayer, setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, calls, count } = $props();
				let key = $state("x");
				let isShown = $state(true);
				setKeymap(keymap);
				export const replacements = count(keymap);
				export const bind = (next) => (key = next);
				export const hide = () => (isShown = false);
				const layer = () => ({ commands: [{ name: "probe", run: () => void calls.push(key) }], bindings: [{ key, cmd: "probe" }] });
			</script>
			{#if isShown}<box focusable focused {@attach keymapLayer(layer)} />{/if}
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls, count: countReplacements } });
		app.press("x");
		app.exports.bind("y");
		flushSync();
		app.press("x");
		app.press("y");
		expect(calls).toEqual(["x", "y"]);
		// The change replaced the layer: it was not taken away and added on top.
		expect(app.exports.replacements.count).toBe(2);
		app.exports.hide();
		flushSync();
		expect(commandNames(app.keymap)).toEqual([]);
	});

	it("puts an inner layer over the outer one, which the script made first", async () => {
		const Inner = svelte`
			<script>
				import { useBindings } from "../../../src/keymap/index.ts";
				let { calls } = $props();
				useBindings(() => ({ bindings: [{ key: "x", cmd: () => void calls.push("inner") }] }));
			</script>
		`;
		const App = svelte`
			<script>
				import { keymapLayer, setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, calls, Inner } = $props();
				setKeymap(keymap);
				const outer = keymapLayer(() => ({ bindings: [{ key: "x", cmd: () => void calls.push("outer") }] }));
			</script>
			<box focusable focused {@attach outer}><Inner {calls} /></box>
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls, Inner } });
		app.press("x");
		expect(calls).toEqual(["inner"]);
	});

	it("gives each element a layer when several share the attachment", async () => {
		const App = svelte`
			<script>
				import { keymapLayer, setKeymap } from "../../../src/keymap/index.ts";
				let { keymap, calls } = $props();
				let focused = $state("first");
				setKeymap(keymap);
				export const focus = (next) => (focused = next);
				const keys = keymapLayer(() => ({ bindings: [{ key: "x", cmd: () => void calls.push(focused) }] }));
			</script>
			<box focusable focused={focused === "first"} {@attach keys} />
			<box focusable focused={focused === "second"} {@attach keys} />
			<box focusable focused={focused === "third"} />
		`;
		const calls: string[] = [];
		const app = await startKeymap(App, { props: { calls } });
		for (const next of ["first", "second", "third"]) {
			app.exports.focus(next);
			flushSync();
			app.press("x");
		}
		expect(calls).toEqual(["first", "second"]);
	});
});
