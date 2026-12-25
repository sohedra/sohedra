import { Readable, Writable } from "node:stream";

import { createCliRenderer } from "@opentui/core";
import type { CliRenderer } from "@opentui/core";
import { flushSync, tick } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { createSvelteSlotRegistry, render } from "../../../src/index.ts";
import { frameOf, start, testRenderer } from "../../helpers/app.ts";

const FOCUS_IN = "\x1b[I";
const FOCUS_OUT = "\x1b[O";

/** What the terminal sends, as if it came from its keyboard. */
function send(renderer: CliRenderer, sequence: string): void {
	renderer.stdin.emit("data", Buffer.from(sequence));
}

const Size = svelte`
	<script>
		import { useTerminal } from "../../../src/index.ts";
		const terminal = useTerminal();
	</script>
	<text>{terminal.width}x{terminal.height}</text>
`;

const Focus = svelte`
	<script>
		import { useTerminal } from "../../../src/index.ts";
		const terminal = useTerminal();
	</script>
	<text>{String(terminal.hasFocus)}</text>
`;

describe("the size", () => {
	it("follows the terminal's", async () => {
		const app = await start(Size, {}, { width: 20, height: 3 });
		expect(await app.frame()).toBe("20x3");
		app.setup.resize(30, 4);
		expect(await app.frame()).toBe("30x4");
	});

	it("takes one listener for many components, and none once they are gone", async () => {
		const Many = svelte`
			<script>
				import { useTerminal } from "../../../src/index.ts";
				let { isShown = true } = $props();
				const terminals = Array.from({ length: 12 }, () => useTerminal());
				let isReading = $state(true);
				export const stop = () => (isReading = false);
			</script>
			{#if isReading}{#each terminals as terminal, i (i)}<text>{terminal.width}</text>{/each}{/if}
		`;
		const { renderer } = await testRenderer();
		const before = renderer.listenerCount("resize");
		const app = await render(Many, { renderer });
		expect(renderer.listenerCount("resize")).toBe(before + 1);
		app.exports["stop"]();
		await tick();
		await vi.waitFor(() => expect(renderer.listenerCount("resize")).toBe(before));
	});
});

describe("the focus of the terminal's window", () => {
	it("is null until the terminal tells, then follows it", async () => {
		const app = await start(Focus);
		expect(await app.frame()).toBe("null");
		send(app.renderer, FOCUS_IN);
		expect(await app.frame()).toBe("true");
		send(app.renderer, FOCUS_OUT);
		expect(await app.frame()).toBe("false");
	});

	it("is known to a component that starts after the terminal told", async () => {
		const app = await start(Focus);
		send(app.renderer, FOCUS_OUT);
		await app.unmount();
		await render(Focus, { renderer: app.renderer });
		expect(await frameOf(app.setup)).toBe("false");
	});

	it("is known when the terminal told while the renderer was made", async () => {
		const stdin = new Readable({ read() {} });
		const stdout = new Writable({ write: (_chunk, _encoding, done) => done() });
		Object.assign(stdout, { isTTY: true, columns: 20, rows: 5, getColorDepth: () => 24 });
		// Boundary: OpenTUI types its streams as the process's own.
		const streams = { stdin: stdin as never, stdout: stdout as never };
		const making = createCliRenderer({ ...streams, consoleMode: "disabled" });
		stdin.push(FOCUS_IN);
		const renderer = await making;
		onTestFinished(async () => {
			renderer.destroy();
			await renderer.closed;
		});
		const seen: unknown[] = [];
		const Reader = svelte`<script>
			import { useTerminal } from "../../../src/index.ts";
			let { seen } = $props();
			seen.push(useTerminal().hasFocus);
		</script>`;
		await render(Reader, { renderer, props: { seen } });
		expect(seen).toEqual([true]);
	});
});

it("the theme mode follows the terminal's colors", async () => {
	const Theme = svelte`
		<script>
			import { useTerminal } from "../../../src/index.ts";
			const terminal = useTerminal();
		</script>
		<text>{String(terminal.themeMode)}</text>
	`;
	const app = await start(Theme);
	expect(await app.frame()).toBe("null");
	send(app.renderer, "\x1b[?997;1n");
	send(app.renderer, "\x1b]10;rgb:ffff/ffff/ffff\x07\x1b]11;rgb:0000/0000/0000\x07");
	await vi.waitFor(async () => expect(await app.frame()).toBe("dark"));
	send(app.renderer, "\x1b[?997;2n");
	send(app.renderer, "\x1b]10;rgb:0000/0000/0000\x07\x1b]11;rgb:ffff/ffff/ffff\x07");
	await vi.waitFor(async () => expect(await app.frame()).toBe("light"));
});

it("the capabilities follow the terminal's replies", async () => {
	const Capabilities = svelte`
		<script>
			import { useTerminal } from "../../../src/index.ts";
			const terminal = useTerminal();
		</script>
		<text>{String(terminal.capabilities?.sixel)}</text>
	`;
	const setup = await testRenderer();
	// OpenTUI takes the replies only once it has set the terminal up, which a test renderer skips. It
	// can't after the first frame.
	await setup.renderer.setupTerminal();
	await render(Capabilities, { renderer: setup.renderer });
	expect(await frameOf(setup)).not.toBe("true");
	// The device attributes of a terminal that shows Sixel images.
	send(setup.renderer, "\x1b[?62;4c");
	await vi.waitFor(async () => expect(await frameOf(setup)).toBe("true"));
});

it("the focused element is the app's own, and null once it is blurred or removed", async () => {
	const Inputs = svelte`
		<script>
			import { useTerminal } from "../../../src/index.ts";
			const terminal = useTerminal();
			let first = $state();
			let second = $state();
			let isShown = $state(true);
			const name = $derived(
				terminal.focusedElement === null ? "none" : terminal.focusedElement === first ? "first" : "second",
			);
			export const focus = (which) => (which === 1 ? first : second).focus();
			export const blur = () => first.blur();
			export const hide = () => (isShown = false);
		</script>
		<text>{name}</text>
		<input bind:this={first} />
		{#if isShown}<input bind:this={second} />{/if}
	`;
	const app = await start(Inputs);
	expect(await app.frame()).toBe("none");
	app.exports.focus(1);
	expect(await app.frame()).toBe("first");
	app.exports.blur();
	expect(await app.frame()).toBe("none");
	app.exports.focus(2);
	expect(await app.frame()).toBe("second");
	app.exports.hide();
	flushSync();
	await tick();
	expect(await app.frame()).toBe("none");
});

describe("the focused element, when it is focused while Svelte inserts it", () => {
	it("is known in an {#each}", async () => {
		const Rows = svelte`
			<script>
				import { useTerminal } from "../../../src/index.ts";
				const terminal = useTerminal();
				let rows = $state([]);
				export const show = (next) => (rows = next);
			</script>
			{#each rows as row (row)}<input focused id={row} />{/each}
			<text>{terminal.focusedElement?.renderable.id ?? "none"}</text>
		`;
		const app = await start(Rows);
		for (const [rows, focused] of [
			[["a"], "a"],
			[["a", "b"], "b"],
			[["b"], "b"],
		]) {
			app.exports.show(rows);
			expect((await app.frame()).trim()).toBe(focused);
		}
	});

	it("is known in a plugin of a slot", async () => {
		const Plugin = svelte`<input focused />`;
		const App = svelte`
			<script>
				import { createSlot, useTerminal } from "../../../src/index.ts";
				let { registry } = $props();
				const Slot = createSlot(registry);
				const terminal = useTerminal();
			</script>
			<text>{terminal.focusedElement?.tag ?? "none"}</text>
			<Slot name="field" />
		`;
		const { renderer, ...setup } = await testRenderer();
		const registry = createSvelteSlotRegistry<{ field: object }>(renderer, {});
		await render(App, { renderer, props: { registry } });
		registry.register({ id: "plugin", slots: { field: () => Plugin } });
		expect(await frameOf({ renderer, ...setup })).toBe("input");
	});
});
