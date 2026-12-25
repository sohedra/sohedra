import { registerCommaBindings, registerTimedLeader } from "@opentui/keymap/addons";
import { registerManagedTextareaLayer } from "@opentui/keymap/addons/opentui";
import { describe, expect, it } from "vitest";

import { startKeymap } from "./keymap-app.ts";
import type { KeymapApp } from "./keymap-app.ts";

function withLeader(keymap: KeymapApp["keymap"]): void {
	registerTimedLeader(keymap, { trigger: { name: "x", ctrl: true }, timeoutMs: 1000 });
}

function withManagedTextarea(keymap: KeymapApp["keymap"], setup: KeymapApp["setup"]): void {
	registerCommaBindings(keymap);
	withLeader(keymap);
	registerManagedTextareaLayer(keymap, setup.renderer, {});
}

const command = (name: string, calls: string[]): object => ({
	name,
	run: () => void calls.push(name),
});
const binding = (key: string, cmd: string): object => ({ key, cmd, desc: cmd });

const Layer = svelte`
	<script>
		import { useBindings } from "../../../src/keymap/index.ts";
		let { layer } = $props();
		useBindings(() => layer);
	</script>
`;

const Layers = svelte`
	<script>
		import { setKeymap } from "../../../src/keymap/index.ts";
		let { keymap, Layer, layers, Prompt, calls } = $props();
		setKeymap(keymap);
		let prompt;
		export const editor = () => prompt.editor();
	</script>
	{#each layers as layer}<Layer {layer} />{/each}
	<Prompt bind:this={prompt} {calls} />
`;

const Prompt = svelte`
	<script>
		import { useBindings } from "../../../src/keymap/index.ts";
		let { calls } = $props();
		let target = $state.raw();
		export const editor = () => target.renderable;
		const press = (name) => () => void calls.push(name);
		useBindings(() => ({
			target,
			bindings: [
				{ key: "!", cmd: press("prompt.shell") },
				{ key: "ctrl+v", cmd: press("prompt.paste") },
				{ key: "escape", cmd: press("prompt.escape") },
			],
		}));
		useBindings(() => ({ target, bindings: [{ key: "tab", cmd: press("prompt.tab") }] }));
	</script>
	<textarea bind:this={target} width={20} height={4} focused />
`;

const Dialog = svelte`
	<script>
		import { useBindings } from "../../../src/keymap/index.ts";
		let { layer } = $props();
		let target = $state.raw();
		useBindings(() => ({ ...layer, target }));
	</script>
	<box id="dialog" bind:this={target} width={20} height={3} focusable />
`;

const App = svelte`
	<script>
		import { setKeymap } from "../../../src/keymap/index.ts";
		let { keymap, Layer, layers, Dialog, dialog } = $props();
		let isOpen = $state(true);
		setKeymap(keymap);
		export const close = () => (isOpen = false);
	</script>
	{#each layers as layer}<Layer {layer} />{/each}
	<text>Dialog: {isOpen ? "open" : "closed"}</text>
	{#if isOpen}<Dialog layer={dialog} />{/if}
`;

describe("a timed leader", () => {
	it.each(["one layer", "a layer each"])(
		"offers the keys of the app and of a dialog, with commands and keys in %s",
		async (kind) => {
			const calls: string[] = [];
			const commands = ["root-refresh", "root-save"].map((name) => command(name, calls));
			const bindings = [binding("<leader>r", "root-refresh"), binding("<leader>s", "root-save")];
			const layers = kind === "one layer" ? [{ commands, bindings }] : [{ commands }, { bindings }];
			const dialog = {
				commands: ["dialog-delete", "dialog-write"].map((name) => command(name, calls)),
				bindings: [binding("<leader>d", "dialog-delete"), binding("<leader>w", "dialog-write")],
			};
			const app = await startKeymap(App, {
				props: { Layer, layers, Dialog, dialog },
				addons: withLeader,
			});
			expect(await app.frame()).toContain("Dialog: open");
			app.renderer.root.findDescendantById("dialog")?.focus();

			await app.step("x", { ctrl: true });
			expect(app.pending()).toBe("<leader>");
			expect(app.active()).toBe("d=dialog-delete,r=root-refresh,s=root-save,w=dialog-write");
			await app.step("r");
			expect(app.pending()).toBe("");
			for (const key of ["w", "d", "s"]) {
				await app.step("x", { ctrl: true });
				await app.step(key);
			}
			expect(calls).toEqual(["root-refresh", "dialog-write", "dialog-delete", "root-save"]);

			app.exports.close();
			expect(await app.frame()).toContain("Dialog: closed");
			await app.step("x", { ctrl: true });
			expect(app.active()).toBe("r=root-refresh,s=root-save");
			await app.step("w");
			expect(calls).toHaveLength(4);
		},
	);

	it("works over a focused textarea the keymap manages, across components", async () => {
		const calls: string[] = [];
		const layers = [
			{ commands: ["session.list", "model.list", "app.exit"].map((name) => command(name, calls)) },
			{
				enabled: { get: () => true, subscribe: () => () => {} },
				bindings: [
					binding("<leader>l", "session.list"),
					binding("<leader>m", "model.list"),
					binding("ctrl+d,<leader>q", "app.exit"),
				],
			},
			{
				commands: [command("tips.toggle", calls)],
				bindings: [binding("<leader>h", "tips.toggle")],
			},
		];
		const app = await startKeymap(Layers, {
			props: { Layer, layers, Prompt, calls },
			addons: withManagedTextarea,
		});
		const editor = app.exports.editor();
		expect(editor.traits.suspend).toBe(true);
		await app.step("x", { ctrl: true });
		expect(app.pending()).toBe("<leader>");
		expect(app.active()).toBe("h=tips.toggle,l=session.list,m=model.list,q=app.exit");
		await app.step("l");
		expect(app.pending()).toBe("");
		await app.step("d", { ctrl: true });
		await app.step("!");
		expect(calls).toEqual(["session.list", "app.exit", "prompt.shell"]);
		expect(editor.plainText).toBe("");
		await app.step("a");
		expect(editor.plainText).toBe("a");
	});
});

it("commands stay reachable while the layer with their keys is off", async () => {
	const Reachable = svelte`
		<script>
			import { reactiveMatcher, setKeymap, useBindings } from "../../../src/keymap/index.ts";
			let { keymap, commands, bindings } = $props();
			let isOn = $state(false);
			setKeymap(keymap);
			export const turnOn = () => (isOn = true);
			useBindings(() => ({ commands }));
			useBindings(() => ({ enabled: reactiveMatcher(() => isOn), bindings }));
		</script>
	`;
	const calls: string[] = [];
	const names = ["console-toggle", "session-list"];
	const app = await startKeymap(Reachable, {
		props: {
			commands: names.map((name) => command(name, calls)),
			bindings: [binding("ctrl+p", "console-toggle"), binding("<leader>l", "session-list")],
		},
		addons: withLeader,
	});
	const reachable = app.keymap.getCommandEntries({ visibility: "reachable" });
	expect(reachable.map((entry) => entry.command.name).sort()).toEqual(names);
	await app.step("p", { ctrl: true });
	expect(calls).toEqual([]);
	app.exports.turnOn();
	await app.step("p", { ctrl: true });
	expect(calls).toEqual(["console-toggle"]);
});
