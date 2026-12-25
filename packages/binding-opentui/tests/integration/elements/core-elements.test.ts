import type {
	EmbeddedTerminalRenderable,
	FrameBufferRenderable,
	InputRenderable,
	ScrollBarRenderable,
	SliderRenderable,
} from "@opentui/core";
import { RGBA } from "@opentui/core";
import { expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import type { TestApp } from "../../helpers/app.ts";

function shown<Shown>(app: TestApp): Shown {
	// Boundary: each app here holds one element, whose class the caller knows.
	return app.setup.renderer.root.getChildren()[0] as Shown;
}

const Slider = svelte`
	<script>
		let options = $props();
		let later = $state.raw(null);
		export const set = (next) => (later = next);
	</script>
	<slider orientation="horizontal" width={20} height={1} {...later ?? options} />
`;

it("a slider moves with the mouse, and tells the handlers the app gives it", async () => {
	const onChange = vi.fn();
	const onMouseDown = vi.fn();
	const onMouseDrag = vi.fn();
	const onMouseUp = vi.fn();
	const app = await start(Slider, { onChange, onMouseDown, onMouseDrag, onMouseUp });
	await app.frame();
	await app.setup.mockMouse.drag(0, 0, 12, 0);
	const slider = shown<SliderRenderable>(app);
	expect(slider.value).toBeGreaterThan(40);
	expect(onChange).toHaveBeenLastCalledWith(slider.value);
	expect(onMouseDown).toHaveBeenCalledOnce();
	expect(onMouseDrag).toHaveBeenCalled();
	expect(onMouseUp).toHaveBeenCalledOnce();
});

it("a slider hears handlers that come later, and not those that went", async () => {
	const onChange = vi.fn();
	const onMouseDown = vi.fn();
	const app = await start(Slider);
	app.exports.set({ onChange, onMouseDown });
	await app.frame();
	await app.setup.mockMouse.click(15, 0);
	expect(onMouseDown).toHaveBeenCalledOnce();
	expect(onChange).toHaveBeenCalled();
	app.exports.set({});
	await app.frame();
	onChange.mockClear();
	await app.setup.mockMouse.click(2, 0);
	expect(onMouseDown).toHaveBeenCalledOnce();
	expect(onChange).not.toHaveBeenCalled();
	expect(shown<SliderRenderable>(app).value).toBeLessThan(50);
});

const Bar = svelte`
	<script>
		let options = $props();
		let later = $state.raw(null);
		export const set = (next) => (later = next);
	</script>
	<scrollbar orientation="vertical" height={6} {...later ?? options} />
`;

it("a scrollbar starts at its position, whatever the order of its options", async () => {
	const app = await start(Bar, { scrollPosition: 30, viewportSize: 20, scrollSize: 100 });
	expect(await app.frame()).toContain("█");
	expect(shown<ScrollBarRenderable>(app).scrollPosition).toBe(30);
});

it("a scrollbar tells onChange its position, and shows only with something to scroll", async () => {
	const onChange = vi.fn();
	const app = await start(Bar, { scrollSize: 100, viewportSize: 20, onChange });
	const bar = shown<ScrollBarRenderable>(app);
	bar.scrollPosition = 10;
	expect(onChange).toHaveBeenLastCalledWith(10);
	app.exports.set({ scrollSize: 10, viewportSize: 20, onChange });
	expect(await app.frame()).toBe("");
	app.exports.set({ scrollSize: 100, viewportSize: 20, onChange });
	expect(await app.frame()).not.toBe("");
});

it("a scrollbar fills its box again once its alignSelf is taken back", async () => {
	const Aligned = svelte`
		<script>let alignSelf = $state("center"); export const clear = () => (alignSelf = undefined);</script>
		<box alignItems="center" width={20}>
			<scrollbar orientation="vertical" height={4} scrollSize={50} viewportSize={20} {alignSelf} />
		</box>
	`;
	const app = await start(Aligned);
	await app.frame();
	const bar = app.setup.renderer.root.getChildren()[0]!.getChildren()[0]!;
	expect(bar.width).toBeLessThan(20);
	app.exports.clear();
	await app.frame();
	expect(bar.width).toBe(20);
});

it("an input still submits with Enter once its keyBindings are set, and once they are gone", async () => {
	const onSubmit = vi.fn();
	const Input = svelte`
		<script>
			let { onSubmit } = $props();
			let keyBindings = $state.raw();
			export const set = (next) => (keyBindings = next);
		</script>
		<input focused value="a" {keyBindings} {onSubmit} />
	`;
	const app = await start(Input, { onSubmit });
	app.exports.set([{ name: "x", action: "submit" }]);
	await app.frame();
	app.setup.mockInput.pressEnter();
	expect(onSubmit).toHaveBeenCalledTimes(1);
	app.setup.mockInput.pressKey("x");
	expect(onSubmit).toHaveBeenCalledTimes(2);
	app.exports.set(undefined);
	await app.frame();
	app.setup.mockInput.pressEnter();
	expect(onSubmit).toHaveBeenCalledTimes(3);
});

it("a diff that is taken away no longer shows", async () => {
	const patch = "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new\n";
	const Diff = svelte`
		<script>let { patch } = $props(); let isShown = $state(true); export const clear = () => (isShown = false);</script>
		<box><diff diff={isShown ? patch : undefined} /><text>after</text></box>
	`;
	const app = await start(Diff, { patch });
	expect(await app.frame()).toContain("new");
	app.exports.clear();
	expect(await app.frame()).toBe("after");
});

it("a text-table shows its rows, and those it gets", async () => {
	const Table = svelte`
		<script>
			const cell = (text) => [{ __isChunk: true, text }];
			let rows = $state.raw([["a", "b"]]);
			export const set = (next) => (rows = next);
		</script>
		<text-table width={9} content={rows.map((row) => row.map(cell))} />
	`;
	const app = await start(Table);
	expect(await app.frame()).toBe("┌───┬───┐\n│a  │b  │\n└───┴───┘");
	app.exports.set([["c", "d"]]);
	expect(await app.frame()).toBe("┌───┬───┐\n│c  │d  │\n└───┴───┘");
});

it("a frame-buffer shows what the app draws in it", async () => {
	const Canvas = svelte`<frame-buffer width={5} height={1} />`;
	const app = await start(Canvas);
	const { frameBuffer } = shown<FrameBufferRenderable>(app);
	frameBuffer.drawText("drawn", 0, 0, RGBA.fromHex("#ffffff"));
	expect(await app.frame()).toBe("drawn");
});

it("an embedded-terminal shows what is written to it, and sends what is typed", async () => {
	const onData = vi.fn();
	const onMouseDown = vi.fn();
	const Terminal = svelte`
		<script>let handlers = $props();</script>
		<embedded-terminal focused width={10} height={2} {...handlers} />
	`;
	const app = await start(Terminal, { onData, onMouseDown });
	shown<EmbeddedTerminalRenderable>(app).write("hello");
	expect(await app.frame()).toBe("hello");
	app.setup.mockInput.pressKey("a");
	expect(onData).toHaveBeenCalled();
	await app.setup.mockMouse.click(1, 1);
	expect(onMouseDown).toHaveBeenCalledOnce();
});

it("a time-to-first-draw shows its label", async () => {
	const app = await start(svelte`<time-to-first-draw label="Up in" precision={0} />`);
	expect(await app.frame()).toMatch(/Up in: \d+ms/);
});

it("an option that the element sets itself has no effect, and a warning says so", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	const app = await start(svelte`<input height={3} value="a" />`);
	await app.frame();
	expect(shown<InputRenderable>(app).height).toBe(1);
	expect(warn.mock.calls[0]![0]).toContain("height of <input> has no effect");
	warn.mockRestore();
});
