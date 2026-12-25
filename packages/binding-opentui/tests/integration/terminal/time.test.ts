import { createTimeline, engine } from "@opentui/core";
import type { Timeline } from "@opentui/core";
import { createTestRenderer, ManualClock } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { render } from "../../../src/index.ts";
import { testRenderer } from "../../helpers/app.ts";

interface Clocked extends TestRendererSetup {
	clock: ManualClock;
	/** Draws what the frames of this many milliseconds draw, and counts those frames. */
	run(milliseconds: number): Promise<number>;
}

async function clocked(): Promise<Clocked> {
	const clock = new ManualClock();
	const setup = await createTestRenderer({
		width: 10,
		height: 2,
		clock,
		targetFps: 60,
		maxFps: 60,
	});
	onTestFinished(() => setup.dispose());
	let frames = 0;
	setup.renderer.on("frame", () => frames++);
	const run = async (milliseconds: number): Promise<number> => {
		frames = 0;
		for (let time = 0; time < milliseconds; time++) {
			clock.advance(1);
			// A frame takes some turns of the event loop: four for each step, as OpenTUI's own test has it.
			for (let turn = 0; turn < 4; turn++) {
				await new Promise((resolve) => setImmediate(resolve));
			}
		}
		return frames;
	};
	return { ...setup, clock, run };
}

function firstLine(setup: TestRendererSetup): string {
	return setup.captureCharFrame().split("\n")[0]!.trim();
}

const WithTimeline = svelte`
	<script>
		import { useTimeline } from "../../../src/index.ts";
		let { options, onready = () => {} } = $props();
		const bar = $state({ x: 0 });
		onready(useTimeline(options).add(bar, { x: 100, duration: 100 }));
	</script>
	<text>{Math.round(bar.x)}</text>
`;

const Ticking = svelte`
	<script>
		import { onAnimationTick } from "../../../src/index.ts";
		let { initial, isFixed = false } = $props();
		let fps = $state(initial);
		let count = $state(0);
		export const setFps = (value) => (fps = value);
		onAnimationTick(isFixed ? initial : () => fps, (_deltaTime, ticks) => (count += ticks));
	</script>
	<text>{count}</text>
`;

describe("useTimeline", () => {
	afterEach(() => engine.clear());

	it("plays on its own app's renderer, beside the default engine", async () => {
		const first = await clocked();
		const second = await clocked();
		const timelines: Timeline[] = [];
		const props = {
			options: { autoplay: false },
			onready: (timeline: Timeline) => timelines.push(timeline),
		};
		await render(WithTimeline, { renderer: first.renderer, props });
		await render(WithTimeline, { renderer: second.renderer, props });
		first.renderer.pause();
		second.renderer.pause();
		timelines[0]!.play();
		timelines[1]!.play();
		const free = createTimeline({ duration: 30 });
		first.clock.advance(20);
		await first.renderOnce();
		expect([timelines[0]!.currentTime, timelines[1]!.currentTime, free.currentTime]).toEqual([
			20, 0, 20,
		]);
		first.renderer.destroy();
		await first.renderer.closed;
		second.clock.advance(30);
		await second.renderOnce();
		expect([timelines[1]!.currentTime, free.currentTime]).toEqual([30, 30]);
	});

	it("draws the state it animates in the same frame", async () => {
		const setup = await clocked();
		await render(WithTimeline, { renderer: setup.renderer, props: { options: {} } });
		setup.renderer.pause();
		await setup.renderOnce();
		setup.clock.advance(50);
		await setup.renderOnce();
		expect(firstLine(setup)).toBe("50");
	});

	it("draws one frame for each update when it is slower than the renderer", async () => {
		const setup = await clocked();
		const options = { duration: 1000, loop: true, frameRate: 20 };
		await render(WithTimeline, { renderer: setup.renderer, props: { options } });
		// The first frame, and one for each of the two updates.
		expect(await setup.run(110)).toBe(3);
		expect(firstLine(setup)).toBe("100");
	});

	it("is paused and leaves the renderer idle once the component is unmounted", async () => {
		const { renderer } = await clocked();
		const onPause = vi.fn();
		const options = { loop: true, onPause };
		const app = await render(WithTimeline, { renderer, props: { options } });
		expect(renderer.liveRequestCount).toBe(1);
		await app.unmount();
		expect(renderer.liveRequestCount).toBe(0);
		expect(onPause).toHaveBeenCalledOnce();
	});

	it("that throws leaves the updates of every app running", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const setup = await clocked();
		const onComplete = (): never => {
			throw new Error("complete failed");
		};
		await render(WithTimeline, {
			renderer: setup.renderer,
			props: { options: { duration: 100, onComplete } },
		});
		const other = await testRenderer();
		const Counts = svelte`
			<script>let count = $state(0); export const add = () => count++;</script>
			<text>{count}</text>
		`;
		const app = await render(Counts, { renderer: other.renderer });
		await setup.run(200);
		app.exports["add"]();
		// Not `tick` or `frameOf`, which flush, as nothing does in an app that waits.
		await new Promise((resolve) => setTimeout(resolve));
		await other.renderOnce();
		expect(firstLine(other)).toBe("1");
	});

	it("does nothing on a renderer that is already destroyed", async () => {
		const { renderer } = await clocked();
		renderer.destroy();
		await expect(render(WithTimeline, { renderer, props: { options: {} } })).resolves.toBeDefined();
	});
});

describe("onAnimationTick", () => {
	it.each([undefined, 0])(
		"draws its state in the tick's own frame, and %s pauses it",
		async (none) => {
			const setup = await clocked();
			const app = await render(Ticking, { renderer: setup.renderer, props: { initial: 20 } });
			expect(await setup.run(1000)).toBe(21);
			expect(firstLine(setup)).toBe("20");
			app.exports["setFps"](none);
			expect(await setup.run(1000)).toBe(0);
			expect(firstLine(setup)).toBe("20");
			expect(setup.clock.pendingTimerCount).toBe(0);
			app.exports["setFps"](10);
			await setup.run(1000);
			expect(firstLine(setup)).toBe("30");
		},
	);

	it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])("refuses a rate of %s", async (initial) => {
		const { renderer } = await clocked();
		await expect(render(Ticking, { renderer, props: { initial } })).rejects.toThrow(
			expect.objectContaining({ code: "tick_rate" }),
		);
	});

	it("takes a plain rate, and stops when the component is unmounted", async () => {
		const setup = await clocked();
		const props = { initial: 50, isFixed: true };
		const app = await render(Ticking, { renderer: setup.renderer, props });
		await setup.run(100);
		expect(firstLine(setup)).toBe("5");
		await app.unmount();
		await setup.run(100);
		expect(setup.clock.pendingTimerCount).toBe(0);
	});
});
