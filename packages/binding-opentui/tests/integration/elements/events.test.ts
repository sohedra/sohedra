import type { SelectRenderable } from "@opentui/core";
import { tick } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import { rendererFixture } from "../../helpers/tree.ts";

describe("a listener", () => {
	it("added before the renderable is made, hears the renderable's event", async () => {
		const { renderer, root, setup } = await rendererFixture();
		const box = renderer.createElement("box");
		renderer.setAttribute(box, "width", 4);
		renderer.setAttribute(box, "height", 2);
		const onDown = vi.fn();
		renderer.addEventListener(box, "MouseDown", onDown);
		renderer.insert(root, box, null);
		await setup.renderOnce();
		await setup.mockMouse.click(1, 1);
		expect(onDown).toHaveBeenCalledOnce();
	});

	it("runs beside the others of its event, and the event stops once the last is removed", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const box = element("box", { width: 4, height: 2 });
		const first = vi.fn();
		const second = vi.fn();
		renderer.addEventListener(box, "MouseDown", first);
		renderer.addEventListener(box, "MouseDown", second);
		await setup.renderOnce();
		await setup.mockMouse.click(1, 1);
		renderer.removeEventListener(box, "MouseDown", first);
		await setup.mockMouse.click(1, 1);
		renderer.removeEventListener(box, "MouseDown", second);
		expect(box.renderable).toHaveProperty("onMouseDown", undefined);
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).toHaveBeenCalledTimes(2);
	});

	it("of an input's own event hears it", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const input = element("input", { width: 10, focused: true });
		const onInput = vi.fn();
		renderer.addEventListener(input, "Input", onInput);
		await setup.mockInput.typeText("ab");
		expect(onInput).toHaveBeenLastCalledWith("ab");
	});

	it("gets every argument of its event, and gives back its result", async () => {
		const { renderer, element } = await rendererFixture();
		const options = [
			{ name: "a", description: "" },
			{ name: "b", description: "" },
		];
		const select = element("select", { options, width: 10, height: 4 });
		const onChange = vi.fn();
		renderer.addEventListener(select, "Change", onChange);
		// Boundary: a select's renderable is a SelectRenderable.
		(select.renderable as SelectRenderable).moveDown();
		expect(onChange).toHaveBeenCalledWith(1, options[1]);
		const code = element("code", { content: "x" });
		const highlights = vi.fn(() => []);
		renderer.addEventListener(code, "Highlight", highlights);
		expect(code.renderable).toHaveProperty("onHighlight");
		const dispatch = (
			code.renderable as unknown as { onHighlight: (...args: unknown[]) => unknown }
		).onHighlight;
		expect(dispatch([1], {})).toEqual([]);
		expect(highlights).toHaveBeenCalledWith([1], {});
	});

	it("of an event of the element's own, such as a textarea's onContentChange, is taken", async () => {
		const { renderer, element } = await rendererFixture();
		const textarea = element("textarea");
		expect(() => renderer.addEventListener(textarea, "ContentChange", () => {})).not.toThrow();
		const box = element("box");
		expect(() => renderer.addEventListener(box, "ContentChange", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
	});

	it("of an event OpenTUI does not have, or spelled in lower case, is an error with its code", async () => {
		const { renderer, element } = await rendererFixture();
		const box = element("box");
		expect(() => renderer.addEventListener(box, "Click", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
		expect(() => renderer.addEventListener(box, "mousedown", () => {})).toThrow(
			expect.objectContaining({ code: "unknown_event" }),
		);
		const bold = element("b", {}, element("text"));
		expect(() => renderer.addEventListener(bold, "MouseDown", () => {})).toThrow(
			"Put the listener on the <text>",
		);
	});

	it("is called with OpenTUI's object as this", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const box = element("box", { width: 4, height: 2 });
		const seen: unknown[] = [];
		renderer.addEventListener(box, "MouseDown", function (this: unknown) {
			seen.push(this);
		});
		await setup.renderOnce();
		await setup.mockMouse.click(1, 1);
		expect(seen).toEqual([box.renderable]);
	});

	it("is called with it for a key too, where OpenTUI gives another this", async () => {
		const { renderer, element, setup } = await rendererFixture();
		const box = element("box", { focusable: true, focused: true });
		const seen: unknown[] = [];
		renderer.addEventListener(box, "KeyDown", function (this: unknown) {
			seen.push(this);
		});
		setup.mockInput.pressKey("a");
		expect(seen).toEqual([box.renderable]);
	});

	it("is taken by an EventTarget and an emitter too, and refused by anything else", async () => {
		const { renderer, setup } = await rendererFixture();
		const heard = vi.fn();
		// Boundary: Svelte types every target of `on()` as an element.
		const target = new EventTarget() as never;
		const { keyInput } = setup.renderer;
		renderer.addEventListener(target, "x", heard);
		renderer.addEventListener(keyInput as never, "keypress", heard);
		(target as EventTarget).dispatchEvent(new Event("x"));
		setup.mockInput.pressKey("a");
		expect(heard).toHaveBeenCalledTimes(2);
		renderer.removeEventListener(target, "x", heard);
		renderer.removeEventListener(keyInput as never, "keypress", heard);
		(target as EventTarget).dispatchEvent(new Event("x"));
		setup.mockInput.pressKey("a");
		expect(heard).toHaveBeenCalledTimes(2);
		expect(() => renderer.addEventListener({} as never, "x", heard)).toThrow(
			expect.objectContaining({ code: "not_an_event_target" }),
		);
	});
});

const answer = [[0, 3, "keyword"]];
const Highlighted = svelte`
	<script>let { onHighlight, spread = false } = $props(); const rest = { onHighlight };</script>
	{#if spread}<code content="abc" {...rest} />{:else}<code content="abc" {onHighlight} />{/if}
`;

describe("the answer of onHighlight", () => {
	it.each([{ spread: false }, { spread: true }])("reaches OpenTUI (%o)", async ({ spread }) => {
		const app = await start(Highlighted, { onHighlight: () => answer, spread });
		const [code] = app.setup.renderer.root.getChildren();
		// Boundary: a code's renderable has the callback as an option.
		const { onHighlight } = code as unknown as { onHighlight(): unknown };
		expect(onHighlight()).toBe(answer);
	});
});

it("a listener of svelte/events stops after one event, or with its signal", async () => {
	const { renderer, element, setup } = await rendererFixture();
	const box = element("box", { width: 4, height: 2 });
	const [once, aborted, never] = [vi.fn(), vi.fn(), vi.fn()];
	const controller = new AbortController();
	renderer.addEventListener(box, "MouseDown", once, { once: true });
	renderer.addEventListener(box, "MouseDown", aborted, { signal: controller.signal });
	renderer.addEventListener(box, "MouseDown", never, { signal: AbortSignal.abort() });
	await setup.renderOnce();
	await setup.mockMouse.click(1, 1);
	controller.abort();
	await setup.mockMouse.click(1, 1);
	expect(once).toHaveBeenCalledOnce();
	expect(aborted).toHaveBeenCalledOnce();
	expect(never).not.toHaveBeenCalled();
	expect(box.renderable).toHaveProperty("onMouseDown", undefined);
});

describe("an error in a listener is logged, and the app goes on", () => {
	const Form = svelte`
		<script>
			let { fails } = $props();
			let value = $state("one");
			let isFirst = $state(true);
			let element = $state();
			export const next = () => (isFirst = false);
			export const input = () => element;
			const fail = (name) => () => { if (name === fails) throw new Error(name); };
		</script>
		<input bind:this={element} focused={isFirst} {value} onFocus={fail("onFocus")} onBlur={fail("onBlur")} />
		<input focused={!isFirst} value="second" />
	`;

	it.each(["onFocus", "onBlur"])("%s, when state moves the focus", async (fails) => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		onTestFinished(() => logged.mockRestore());
		const app = await start(Form, { fails });
		app.exports.next();
		expect(await app.frame()).toBe("one\nsecond");
		expect(logged).toHaveBeenCalledExactlyOnceWith(
			`Error in ${fails} of <input>:`,
			expect.objectContaining({ message: fails }),
		);
		const [, second] = app.renderer.root.getChildren();
		expect(app.renderer.currentFocusedRenderable).toBe(second);
	});

	it("onFocus, when the app calls focus()", async () => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		onTestFinished(() => logged.mockRestore());
		const app = await start(Form, { fails: "onFocus" });
		app.exports.input().blur();
		expect(() => app.exports.input().focus()).not.toThrow();
		expect(logged).toHaveBeenCalledTimes(2);
	});
});

describe("a value that state sets is not the user's", () => {
	it("so two inputs can follow each other", async () => {
		const Temperatures = svelte`
			<script>
				let celsius = $state("");
				let fahrenheit = $state("");
			</script>
			<input
				focused
				value={celsius}
				onInput={(value) => {
					celsius = value;
					fahrenheit = String(Math.round(Number(value) * 1.8 + 32));
				}}
			/>
			<input
				value={fahrenheit}
				onInput={(value) => {
					fahrenheit = value;
					celsius = String(Math.round((Number(value) - 32) / 1.8));
				}}
			/>
		`;
		const app = await start(Temperatures);
		for (const key of "20.4") {
			app.setup.mockInput.pressKey(key);
			await tick();
		}
		expect(await app.frame()).toBe("20.4\n69");
	});

	it("so a slider and a scrollbar tell onChange only what the mouse does", async () => {
		const Bars = svelte`
			<script>
				let { log } = $props();
				let value = $state(1);
				let max = $state(10);
				export const set = () => { value = 5; };
				export const lower = () => { max = 3; };
			</script>
			<slider orientation="horizontal" width={10} height={1} min={0} {max} {value} onChange={() => log("slider")} />
			<scrollbar
				orientation="horizontal" width={10} height={1} scrollSize={40} viewportSize={10}
				scrollPosition={value} onChange={() => log("scrollbar")}
			/>
		`;
		const log = vi.fn();
		const app = await start(Bars, { log });
		app.exports.set();
		await app.frame();
		app.exports.lower();
		await app.frame();
		expect(log).not.toHaveBeenCalled();
		await app.setup.mockMouse.click(1, 0);
		await app.setup.mockMouse.click(5, 1);
		expect(new Set(log.mock.calls.flat())).toEqual(new Set(["slider", "scrollbar"]));
	});

	it("but what a listener writes to an object itself is heard", async () => {
		const Writes = svelte`
			<script>
				let { log } = $props();
				let isFocused = $state(false);
				export const focus = () => (isFocused = true);
				let other;
			</script>
			<input focused={isFocused} onFocus={() => (other.renderable.value = "written")} />
			<input bind:this={other} onInput={(value) => log(value)} />
		`;
		const log = vi.fn();
		const app = await start(Writes, { log });
		app.exports.focus();
		await app.frame();
		expect(log).toHaveBeenCalledExactlyOnceWith("written");
	});
});

describe("onFocus and onBlur", () => {
	it("hear the element's own focus, also the first", async () => {
		const App = svelte`
			<script>
				let { log } = $props();
				let isFirst = $state(true);
				export const next = () => (isFirst = false);
			</script>
			<input focused={isFirst} onFocus={() => log("a focused")} onBlur={() => log("a blurred")} />
			<box focusable focused={!isFirst} onFocus={() => log("b focused")} />
		`;
		const log = vi.fn();
		const app = await start(App, { log });
		app.exports.next();
		await app.frame();
		expect(log.mock.calls.flat()).toEqual(["a focused", "a blurred", "b focused"]);
	});

	it("may set state while an {#each} inserts the element", async () => {
		const App = svelte`
			<script>
				let focused = $state("none");
				let items = $state([]);
				export const show = () => (items = ["one"]);
			</script>
			<text>{focused}</text>
			{#each items as item (item)}<input focused onFocus={() => (focused = item)} />{/each}
		`;
		const app = await start(App);
		app.exports.show();
		expect(await app.frame()).toBe("one");
	});
});

it("a listener of the renderer may set state while an {#each} inserts an element", async () => {
	const App = svelte`
		<script>
			import { useRenderer } from "../../../src/index.ts";
			import { on } from "svelte/events";
			const renderer = useRenderer();
			let focused = $state("none");
			let items = $state([]);
			$effect(() => on(renderer, "focused_renderable", (now) => (focused = now ? "some" : "none")));
			export const show = (next) => (items = next);
		</script>
		<text>{focused}</text>
		{#each items as item (item)}<input focused />{/each}
	`;
	const app = await start(App);
	app.exports.show([1]);
	expect(await app.frame()).toBe("some");
	app.exports.show([]);
	expect(await app.frame()).toBe("none");
});
