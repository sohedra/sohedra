import { flushSync } from "svelte";
import { writable } from "svelte/store";
import { describe, expect, it } from "vitest";

import { reactiveMatcher } from "../../../src/keymap/index.ts";
import { startKeymap } from "./keymap-app.ts";

const Guarded = svelte`
	<script>
		import { setKeymap, useBindings } from "../../../src/keymap/index.ts";
		let { keymap, calls, enabled } = $props();
		setKeymap(keymap);
		useBindings(() => ({ enabled, bindings: [{ key: "x", cmd: () => void calls.push("x") }] }));
	</script>
`;

const Mode = svelte`
	<script>
		import { reactiveMatcher, setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
		let { keymap, calls, onread, onlayer } = $props();
		let mode = $state("visual");
		let isMounted = $state(true);
		setKeymap(keymap);
		export const change = (next) => (mode = next);
		const enabled = reactiveMatcher(() => {
			onread?.();
			return mode === "normal";
		});
		useBindings(() => {
			onlayer?.();
			return { enabled, bindings: [{ key: "x", cmd: () => void calls.push(mode) }] };
		});
		const keys = useActiveKeys();
	</script>
	<text>{keys.current.length} keys</text>
`;

describe("reactiveMatcher", () => {
	it("turns a layer on and off at once, without a new layer", async () => {
		const calls: string[] = [];
		let layers = 0;
		const app = await startKeymap(Mode, { props: { calls, onlayer: () => (layers += 1) } });
		const atStart = layers;
		app.press("x");
		expect(calls).toEqual([]);
		app.exports.change("normal");
		app.press("x");
		expect(calls).toEqual(["normal"]);
		app.exports.change("visual");
		app.press("x");
		expect(calls).toEqual(["normal"]);
		flushSync();
		expect(layers).toBe(atStart);
	});

	it("tells the keymap, so that what reads the active keys follows", async () => {
		const app = await startKeymap(Mode, { props: { calls: [] } });
		expect(await app.frame()).toBe("0 keys");
		app.exports.change("normal");
		expect(await app.frame()).toBe("1 keys");
		app.exports.change("visual");
		expect(await app.frame()).toBe("0 keys");
	});

	it("reports changes only", () => {
		let calls = 0;
		const stop = reactiveMatcher(() => true).subscribe(() => (calls += 1));
		expect(calls).toBe(0);
		stop();
	});

	it("stops with the layer", async () => {
		let reads = 0;
		const app = await startKeymap(Mode, { props: { calls: [], onread: () => (reads += 1) } });
		app.exports.change("normal");
		flushSync();
		await app.unmount();
		const atEnd = reads;
		expect(atEnd).toBeGreaterThan(0);
		app.exports.change("visual");
		flushSync();
		expect(reads).toBe(atEnd);
	});

	it("follows state for a layer that an effect registers, without running the effect again", async () => {
		const App = svelte`
			<script>
				import { reactiveMatcher, setKeymap, useActiveKeys, useKeymap } from "../../../src/keymap/index.ts";
				let { keymap, onregister } = $props();
				let isOn = $state(false);
				setKeymap(keymap);
				export const turn = (next) => (isOn = next);
				const keymapNow = useKeymap();
				$effect(() => {
					onregister();
					return keymapNow.current.registerLayer({
						enabled: reactiveMatcher(() => isOn),
						bindings: [{ key: "x", cmd: () => {} }],
					});
				});
				const keys = useActiveKeys();
			</script>
			<text>{keys.current.length} keys</text>
		`;
		let registered = 0;
		const app = await startKeymap(App, { props: { onregister: () => (registered += 1) } });
		expect(await app.frame()).toBe("0 keys");
		app.exports.turn(true);
		expect(await app.frame()).toBe("1 keys");
		expect(registered).toBe(1);
	});

	it("follows a Svelte store through fromStore", async () => {
		const App = svelte`
			<script>
				import { fromStore } from "svelte/store";
				import { reactiveMatcher, setKeymap, useActiveKeys, useBindings } from "../../../src/keymap/index.ts";
				let { keymap, store } = $props();
				setKeymap(keymap);
				const value = fromStore(store);
				useBindings(() => ({
					enabled: reactiveMatcher(() => value.current),
					bindings: [{ key: "x", cmd: () => {} }],
				}));
				const keys = useActiveKeys();
			</script>
			<text>{keys.current.length} keys</text>
		`;
		const store = writable("");
		const app = await startKeymap(App, { props: { store } });
		expect(await app.frame()).toBe("0 keys");
		store.set("something");
		expect(await app.frame()).toBe("1 keys");
	});
});

describe("a store with get and subscribe", () => {
	it("is a condition as it is, and is left with the layer", async () => {
		let isOn = false;
		const listeners = new Set<() => void>();
		const set = (next: boolean): void => {
			isOn = next;
			for (const listener of listeners) {
				listener();
			}
		};
		const enabled = {
			get: () => isOn,
			subscribe(listener: () => void) {
				listeners.add(listener);
				return () => listeners.delete(listener);
			},
		};
		const calls: string[] = [];
		const app = await startKeymap(Guarded, { props: { calls, enabled } });
		expect(listeners.size).toBe(1);
		app.press("x");
		set(true);
		app.press("x");
		set(false);
		app.press("x");
		expect(calls).toEqual(["x"]);
		await app.unmount();
		expect(listeners.size).toBe(0);
	});
});
