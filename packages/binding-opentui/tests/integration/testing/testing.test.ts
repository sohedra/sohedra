import { describe, expect, it, vi } from "vitest";

import { testRender } from "../../../src/testing/index.ts";

const Counter = svelte`
	<script>
		import { getContext } from "svelte";
		import { onKey } from "../../../src/index.ts";
		let { label = "count", log = [], fails = false } = $props();
		let count = $state(0);
		export const add = () => count++;
		onKey((key) => { if (key.name === "+") count++; });
		$effect(() => {
			if (fails) throw new Error("the effect failed");
			return () => log.push("end");
		});
	</script>
	<text>{getContext("prefix") ?? ""}{label} {count}</text>
	{#if count === 0}<text>nothing yet</text>{/if}
`;

const SIZE = { width: 20, height: 3 };

/** What the frame has, line by line, without its empty ends. */
function lines(app: { captureCharFrame(): string }): string[] {
	const all = app.captureCharFrame().split("\n");
	return all.map((line) => line.trimEnd()).filter((line) => line !== "");
}

describe("testRender", () => {
	it("draws a component with its props and context, and resizes", async () => {
		await using app = await testRender(Counter, {
			props: { label: "clicks" },
			context: new Map([["prefix", "> "]]),
			renderer: SIZE,
		});
		await app.renderOnce();
		expect(lines(app)).toEqual(["> clicks 0", "nothing yet"]);
		expect(app.renderer.width).toBe(20);
		app.resize(30, 4);
		expect(app.renderer.width).toBe(30);
	});

	it("draws the state changes made right before renderOnce", async () => {
		await using app = await testRender(Counter, { renderer: SIZE });
		// OpenTUI's default timelines move to the last app. They held up this one's frames a little.
		await using _last = await testRender(Counter, { renderer: SIZE });
		app.exports["add"]();
		await app.renderOnce();
		expect(lines(app)).toEqual(["count 1"]);
		app.mockInput.pressKey("+");
		await app.renderOnce();
		expect(lines(app)).toEqual(["count 2"]);
	});

	it("has destroyed what was removed once a frame is drawn", async () => {
		await using app = await testRender(Counter, { renderer: SIZE });
		const removed = app.renderer.root.getChildren()[1]!;
		app.exports["add"]();
		let wasDestroyed: boolean | null = null;
		app.renderer.setFrameCallback(async () => {
			wasDestroyed ??= removed.isDestroyed;
		});
		await app.renderOnce();
		expect(wasDestroyed).toBe(true);
	});

	it.each(["flush", "waitForVisualIdle", "waitForFrame", "waitFor"] as const)(
		"draws them in %s too",
		async (name) => {
			await using app = await testRender(Counter, { renderer: SIZE });
			await app.renderOnce();
			app.exports["add"]();
			switch (name) {
				case "waitForFrame":
					await app.waitForFrame((frame) => frame.includes("count 1"));
					break;
				case "waitFor":
					await app.waitFor(() => lines(app)[0] === "count 1");
					break;
				default:
					await app[name]();
			}
			expect(lines(app)).toEqual(["count 1"]);
		},
	);

	it.each(["dispose", "destroy"] as const)("ends the app on %s, without a word", async (how) => {
		const errors = vi.spyOn(console, "error");
		const log: string[] = [];
		const app = await testRender(Counter, { props: { log }, renderer: SIZE });
		if (how === "destroy") {
			app.renderer.destroy();
		}
		await app.dispose();
		expect(log).toEqual(["end"]);
		expect(app.renderer.isDestroyed).toBe(true);
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});

	it("leaves the renderer running on unmount", async () => {
		const log: string[] = [];
		await using app = await testRender(Counter, { props: { log }, renderer: SIZE });
		await app.unmount();
		expect(log).toEqual(["end"]);
		await app.renderOnce();
		expect(lines(app)).toEqual([]);
	});

	it("rejects when the component fails to start, with its renderer destroyed", async () => {
		const onDestroy = vi.fn();
		await expect(
			testRender(Counter, { props: { fails: true }, renderer: { ...SIZE, onDestroy } }),
		).rejects.toThrow("the effect failed");
		expect(onDestroy).toHaveBeenCalledOnce();
	});
});
