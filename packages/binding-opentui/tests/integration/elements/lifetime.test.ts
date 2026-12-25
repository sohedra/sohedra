import type { Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/opentui/elements";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import { rendererFixture } from "../../helpers/tree.ts";

afterEach(() => {
	vi.restoreAllMocks();
});

describe("an object that something else destroyed", () => {
	it("is left alone when its element, or what is in it, changes or goes", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { renderer, element, text } = await rendererFixture();
		const box = element("box", { width: 10 });
		const loose = text("loose", box);
		const inner = element("text", {}, box);
		const inText = text("inner", inner);
		(box.renderable as Renderable).destroyRecursively();
		renderer.setText(loose, " ");
		renderer.setText(inText, "other");
		renderer.setAttribute(box, "width", 12);
		renderer.setAttribute(inner, "fg", "red");
		renderer.addEventListener(box, "MouseDown", () => {});
		renderer.insert(box, renderer.createText("late"), null);
		renderer.insert(box, renderer.createElement("box"), loose);
		renderer.remove(loose);
		renderer.remove(inner);
		renderer.remove(box);
		await Promise.resolve();
		expect(warn).not.toHaveBeenCalled();
	});

	it("does not stop its siblings", async () => {
		const { renderer, root, element, text, frame } = await rendererFixture();
		const first = element("text");
		text("first", first);
		const second = element("text");
		text("second", second);
		(second.renderable as Renderable).destroyRecursively();
		const third = renderer.createElement("text");
		renderer.insert(third, renderer.createText("third"), null);
		renderer.insert(root, third, second);
		expect(await frame()).toBe("first\nthird");
	});
});

it("a cleanup finds the object of its element alive", async () => {
	const Cleanup = svelte`
		<script>
			let { log } = $props();
			let isShown = $state(true);
			let element;
			$effect(() => () => log.push("app"));
			export const hide = () => (isShown = false);
			const watch = (node) => () => log.push(node.renderable.isDestroyed, node.renderable.value);
		</script>
		{#if isShown}<input value="typed" {@attach watch} />{/if}
	`;
	const log: unknown[] = [];
	const app = await start(Cleanup, { log });
	app.exports.hide();
	await app.frame();
	expect(log).toEqual([false, "typed"]);
});

it("a late focus or blur of an element that is gone does nothing", async () => {
	const Gone = svelte`
		<script>let { elements } = $props(); let isShown = $state(true); export const hide = () => (isShown = false);</script>
		{#if isShown}<input {@attach (node) => void elements.push(node)} />{/if}
	`;
	const elements: OpenTUIElement[] = [];
	const app = await start(Gone, { elements });
	app.exports.hide();
	expect(await app.frame()).toBe("");
	elements[0]!.focus();
	elements[0]!.blur();
	expect(app.renderer.currentFocusedRenderable).toBeNull();
});

it("a listener that throws as its element goes does not keep the others there", async () => {
	const Blurs = svelte`
		<script>
			let isShown = $state(true);
			export const hide = () => (isShown = false);
			const fail = () => { throw new Error("blurred"); };
		</script>
		{#if isShown}<input focused onBlur={fail} /><text>one</text><text>two</text>{/if}
	`;
	const uncaught = vi.fn();
	process.on("uncaughtException", uncaught);
	onTestFinished(() => void process.off("uncaughtException", uncaught));
	const app = await start(Blurs);
	const objects = app.renderer.root.getChildren();
	app.exports.hide();
	await app.frame();
	expect(objects.map(({ isDestroyed }) => isDestroyed)).toEqual([true, true, true]);
	await vi.waitFor(() => expect(uncaught).toHaveBeenCalledOnce());
	expect(uncaught.mock.calls[0]![0]).toHaveProperty("message", "blurred");
});

it("an element that is made again keeps the focus where it is", async () => {
	const Both = svelte`
		<script>let font = $state("tiny"); export const drop = () => (font = undefined);</script>
		<select focused {font} options={[{ name: "a", description: "" }]} height={4} />
		<input />
	`;
	const app = await start(Both);
	const [, input] = app.renderer.root.getChildren();
	input!.focus();
	app.exports.drop();
	await app.frame();
	expect(app.renderer.currentFocusedRenderable === input).toBe(true);
});
