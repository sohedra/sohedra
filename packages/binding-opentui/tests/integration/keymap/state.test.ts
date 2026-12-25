import { stringifyKeySequence } from "@opentui/keymap";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { startKeymap } from "./keymap-app.ts";

describe("useActiveKeys", () => {
	it("follows the focus", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				let first = $state.raw();
				let second = $state.raw();
				setKeymap(keymap);
				export const boxes = { second: () => second };
				useBindings(() => ({ target: first, bindings: [{ key: "x", cmd: () => {} }] }));
				useBindings(() => ({ target: second, bindings: [{ key: "y", cmd: () => {} }] }));
				const keys = useActiveKeys();
			</script>
			<text>Active:{#each keys.current as key}{key.stroke.name}{/each}</text>
			<box bind:this={first} focusable focused />
			<box bind:this={second} focusable />
		`;
		const app = await startKeymap(App);
		expect(await app.frame()).toBe("Active:x");
		app.exports.boxes.second().focus();
		expect(await app.frame()).toBe("Active:y");
		app.exports.boxes.second().blur();
		expect(await app.frame()).toBe("Active:");
	});

	it("takes the options of the keymap's getActiveKeys", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				setKeymap(keymap);
				useBindings(() => ({ bindings: [{ key: "x", cmd: () => {}, desc: "Delete" }] }));
				const keys = useActiveKeys({ includeMetadata: true });
			</script>
			<text>{keys.current.map((key) => key.bindingAttrs?.desc).join(",")}</text>
		`;
		const app = await startKeymap(App);
		expect(await app.frame()).toBe("Delete");
	});
});

const Pending = svelte`
	<script>
		import { setKeymap, useBindings, usePendingSequence } from "../../../src/keymap/index.ts";
		let { keymap, stringify, enabled = true } = $props();
		setKeymap(keymap);
		useBindings(() => ({ bindings: [{ key: "dd", cmd: () => {} }], enabled }));
		const pending = usePendingSequence();
		const hint = $derived(stringify(pending.current, { preferDisplay: true }));
	</script>
	<text>Pending: {hint}</text>
	{#if pending.current.length > 0}<text>waiting</text>{/if}
`;

describe("usePendingSequence", () => {
	it("follows the keys pressed", async () => {
		const app = await startKeymap(Pending, { props: { stringify: stringifyKeySequence } });
		expect(await app.frame()).toBe("Pending:");
		app.press("d");
		expect(await app.frame()).toBe("Pending: d\nwaiting");
		app.press("x");
		expect(await app.frame()).toBe("Pending:");
	});

	it("can find the sequence out of date while Svelte reads it", async () => {
		let isEnabled = true;
		const app = await startKeymap(Pending, {
			props: { stringify: stringifyKeySequence, enabled: () => isEnabled },
		});
		app.press("d");
		// The keymap can't know that this function has another answer until it asks again.
		isEnabled = false;
		expect(await app.frame()).toBe("Pending:");
		expect(app.keymap.hasPendingSequence()).toBe(false);
	});
});

describe("useKeymapSelector", () => {
	it("runs again only when the keymap changed", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings, useKeymapSelector } from "../../../src/keymap/index.ts";
				let { keymap, onselect } = $props();
				let tick = $state(0);
				let key = $state("x");
				setKeymap(keymap);
				export const next = () => (tick += 1);
				export const bind = (value) => (key = value);
				for (const name of ["first", "second"]) {
					useBindings(() => {
						void tick;
						return { commands: [{ name, run() {} }], bindings: [{ key: name === "first" ? key : "y", cmd: name }] };
					});
				}
				const count = useKeymapSelector((keymap) => {
					onselect();
					return keymap.getCommandEntries().length;
				});
			</script>
			<text>{count.current}</text>
		`;
		let runs = 0;
		const app = await startKeymap(App, { props: { onselect: () => (runs += 1) } });
		expect(await app.frame()).toBe("2");
		const before = runs;
		app.exports.next();
		flushSync();
		expect(runs - before).toBe(0);
		app.exports.bind("z");
		flushSync();
		expect(runs - before).toBe(1);
	});

	it("follows the state its function reads", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useBindings, useKeymapSelector } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				let name = $state("save");
				setKeymap(keymap);
				export const look = (next) => (name = next);
				useBindings(() => ({ commands: [{ name: "save", run() {} }] }));
				const found = useKeymapSelector((keymap) =>
					keymap.getCommands().some((command) => command.name === name),
				);
			</script>
			<text>{found.current ? "found" : "missing"}</text>
		`;
		const app = await startKeymap(App);
		expect(await app.frame()).toBe("found");
		app.exports.look("open");
		expect(await app.frame()).toBe("missing");
	});

	it("listens to the keymap only while something reads it", async () => {
		const App = svelte`
			<script>
				import { setKeymap, useActiveKeys } from "../../../src/keymap/index.ts";
				let { keymap } = $props();
				let isShown = $state(true);
				setKeymap(keymap);
				export const hide = () => (isShown = false);
				const keys = useActiveKeys();
				const same = useActiveKeys();
			</script>
			{#if isShown}<text>{keys.current.length + same.current.length}</text>{/if}
		`;
		let listeners = 0;
		const app = await startKeymap(App, {
			addons(keymap) {
				const on = keymap.on.bind(keymap) as (...args: unknown[]) => () => void;
				keymap.on = (...args: unknown[]) => {
					const off = on(...args);
					listeners += 1;
					return () => {
						listeners -= 1;
						off();
					};
				};
			},
		});
		expect(listeners).toBe(1);
		app.exports.hide();
		await app.frame();
		expect(listeners).toBe(0);
	});
});
