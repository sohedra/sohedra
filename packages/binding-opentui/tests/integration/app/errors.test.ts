import { Readable, Writable } from "node:stream";

import { createTestRenderer } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { mount, render, writeToScrollback } from "../../../src/index.ts";
import { start, testRenderer } from "../../helpers/app.ts";
import type { TestApp } from "../../helpers/app.ts";

const Counting = svelte`
	<script>
		let { log } = $props();
		let count = $state(0);
		export const add = () => count++;
		$effect(() => { log.push(count); return () => log.push("end"); });
	</script>
	<text>{count}</text>
`;

const Failing = svelte`
	<script>
		let { log, at = 0 } = $props();
		let count = $state(0);
		export const add = () => count++;
		$effect(() => {
			if (count === at) throw new Error("the effect failed");
			return () => log.push("end");
		});
	</script>
	<text>failing {count}</text>
`;

/** OpenTUI opens its console over the lower lines when an error reaches the process. */
async function firstLine(app: TestApp): Promise<string> {
	return (await app.frame()).split("\n")[0]!;
}

/** The errors that reach the process, which the runner would fail on. */
function uncaught(): unknown[] {
	vi.spyOn(console, "error").mockImplementation(() => {});
	const errors: unknown[] = [];
	const others = process.listeners("uncaughtException");
	process.removeAllListeners("uncaughtException");
	process.on("uncaughtException", (error) => errors.push(error));
	restore = () => {
		process.removeAllListeners("uncaughtException");
		for (const listener of others) {
			process.on("uncaughtException", listener);
		}
	};
	return errors;
}
let restore = (): void => {};
afterEach(() => {
	restore();
	vi.restoreAllMocks();
});

describe("an error in an effect", () => {
	it("rejects render when it is the first run, and leaves the renderer empty", async () => {
		const { renderer } = await testRenderer();
		await expect(render(Failing, { renderer, props: { log: [] } })).rejects.toThrow(
			"the effect failed",
		);
		expect(renderer.root.getChildren()).toEqual([]);
		expect(renderer.isDestroyed).toBe(false);
	});

	it("ends its app later on, and the other apps go on", async () => {
		const errors = uncaught();
		const failingLog: unknown[] = [];
		const countingLog: unknown[] = [];
		const failing = await start(Failing, { log: failingLog, at: 1 });
		const counting = await start(Counting, { log: countingLog });
		failing.exports.add();
		counting.exports.add();
		flushSync();
		expect(countingLog).toEqual([0, "end", 1]);
		expect(await firstLine(counting)).toBe("1");
		expect(await firstLine(failing)).toBe("");
		expect(failingLog).toEqual(["end"]);
		await vi.waitFor(() =>
			expect(errors).toEqual([
				expect.objectContaining({ message: expect.stringContaining("the effect failed") }),
			]),
		);
	});

	it("of a layer ends the layer, and the app goes on", async () => {
		const errors = uncaught();
		const app = await start(Counting, { log: [] });
		const target = app.setup.renderer.root;
		const layer = mount(Failing, { target, props: { log: [], at: 1 } });
		expect(await app.frame()).toBe("0\nfailing 0");
		layer["add"]();
		app.exports.add();
		expect(await firstLine(app)).toBe("1");
		await vi.waitFor(() => expect(errors).toHaveLength(1));
	});
});

describe("a cleanup that fails", () => {
	const Untidy = svelte`
		<script>
			let { fails = false } = $props();
			let count = $state(0);
			export const add = () => count++;
			$effect(() => () => { throw new Error("the cleanup failed"); });
			$effect(() => {
				if (fails || count > 0) throw new Error("the effect failed");
			});
		</script>
		<text>untidy</text>
	`;
	const failed = (what: string): unknown =>
		expect.objectContaining({ message: expect.stringContaining(`the ${what} failed`) });

	/** A terminal of its own for `render`, and whether it is in raw mode. */
	function terminal() {
		const state = { isRaw: false };
		const stdin = Object.assign(new Readable({ read() {} }), {
			isTTY: true,
			setRawMode: (isRaw: boolean) => void (state.isRaw = isRaw),
		});
		const stdout = new Writable({ write: (_chunk, _encoding, done) => done() });
		Object.assign(stdout, { isTTY: true, columns: 20, rows: 5, getColorDepth: () => 24 });
		// Boundary: OpenTUI types its streams as the process's own.
		const streams = { stdin: stdin as never, stdout: stdout as never };
		return { state, config: { ...streams, consoleMode: "disabled" as const } };
	}

	it("restores the terminal on unmount, which rejects with its error", async () => {
		const { state, config } = terminal();
		const app = await render(Untidy, { renderer: config });
		expect(state.isRaw).toBe(true);
		await expect(app.unmount()).rejects.toEqual(failed("cleanup"));
		expect(app.renderer.isDestroyed).toBe(true);
		expect(state.isRaw).toBe(false);
	});

	it("after an error in an effect restores the terminal, and both errors are reported", async () => {
		const errors = uncaught();
		const { state, config } = terminal();
		const app = await render(Untidy, { renderer: config });
		app.exports["add"]();
		flushSync();
		await vi.waitFor(() => expect(errors).toEqual([failed("effect"), failed("cleanup")]));
		expect(state.isRaw).toBe(false);
	});

	it("is written out before the first error, when that one ends the process", async () => {
		const errors = uncaught();
		const written = vi.spyOn(console, "error");
		const app = await start(Untidy);
		// Boundary: the runner always handles uncaught errors, and an app on its own does not.
		vi.spyOn(process, "listenerCount").mockReturnValue(0);
		app.exports.add();
		flushSync();
		await vi.waitFor(() => expect(errors).toEqual([failed("effect")]));
		expect(written).toHaveBeenCalledWith(failed("cleanup"));
	});

	it("while the app starts, does not hide the error that ended it", async () => {
		const errors = uncaught();
		const { state, config } = terminal();
		const app = render(Untidy, { renderer: config, props: { fails: true } });
		await expect(app).rejects.toEqual(failed("effect"));
		await vi.waitFor(() => expect(errors).toEqual([failed("cleanup")]));
		expect(state.isRaw).toBe(false);
	});

	it("is reported when the renderer's end is what unmounts the app", async () => {
		const errors = uncaught();
		const { renderer } = await testRenderer();
		await render(Untidy, { renderer });
		renderer.destroy();
		await vi.waitFor(() => expect(errors).toEqual([failed("cleanup")]));
	});

	it("does not hide the error of a layer", async () => {
		const errors = uncaught();
		const app = await start(Counting, { log: [] });
		const layer = mount(Untidy, { target: app.renderer.root });
		await app.frame();
		layer["add"]();
		flushSync();
		await vi.waitFor(() => expect(errors).toEqual([failed("effect"), failed("cleanup")]));
		expect(await firstLine(app)).toBe("0");
	});

	it("does not hide the error of what is written to the scrollback", async () => {
		const errors = uncaught();
		const { renderer } = await createTestRenderer({
			screenMode: "split-footer",
			externalOutputMode: "capture-stdout",
		});
		onTestFinished(() => renderer.destroy());
		expect(() => writeToScrollback(renderer, Untidy, { props: { fails: true } })).toThrow(
			"the effect failed",
		);
		await vi.waitFor(() => expect(errors).toEqual([failed("cleanup")]));
	});
});

describe("a renderer that ends", () => {
	it("before render, gives an app that is over", async () => {
		const setup = await createTestRenderer({ width: 10, height: 2 });
		setup.renderer.destroy();
		const log: unknown[] = [];
		const app = await render(Counting, { renderer: setup.renderer, props: { log } });
		expect(log.at(-1)).toBe("end");
		await app.unmount();
	});

	it("while the app starts, ends the app", async () => {
		const Ending = svelte`<script>
			import { useRenderer } from "../../../src/index.ts";
			let { log } = $props();
			$effect(() => () => log.push("end"));
			useRenderer().destroy();
		</script><text>x</text>loose`;
		const setup = await createTestRenderer({ width: 10, height: 2 });
		const log: unknown[] = [];
		await render(Ending, { renderer: setup.renderer, props: { log } });
		expect(log).toEqual(["end"]);
	});
});

it("render refuses an object that is neither a config nor its core's renderer", async () => {
	class CliRenderer {}
	// Boundary: what an app with two copies of core passes.
	const renderer = new CliRenderer() as never;
	await expect(render(Counting, { renderer, props: { log: [] } })).rejects.toThrow(
		expect.objectContaining({ code: "not_a_renderer" }),
	);
});

it("mount does not start an app: render does", async () => {
	const { renderer } = await testRenderer();
	const start = (): unknown => mount(Counting, { target: renderer.root, props: { log: [] } });
	for (let time = 0; time < 2; time++) {
		expect(start).toThrow(expect.objectContaining({ code: "mount_before_app" }));
	}
	expect(renderer.root.getChildren()).toEqual([]);
	const app = await render(Counting, { renderer, props: { log: [] } });
	expect(start).not.toThrow();
	await app.unmount();
	expect(start).toThrow(expect.objectContaining({ code: "mount_before_app" }));
});
