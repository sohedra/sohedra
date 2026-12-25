import type { LineNumberRenderable } from "@opentui/core";
import { flushSync } from "svelte";
import { expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";

const Swapped = svelte`
<script>
	let content = $state("one");
	let isShown = $state(true);
	export const set = (next) => (content = next);
	export const show = (next) => (isShown = next);
</script>
<line-number>
	{#if isShown}{#key content}<code {content} />{/key}{/if}
</line-number>
`;

it("shows the new content of a {#key}, and nothing without one", async () => {
	const app = await start(Swapped);
	expect(await app.frame()).toBe(" 1 one");
	app.exports.set("two");
	expect(await app.frame()).toBe(" 1 two");
	app.exports.show(false);
	expect(await app.frame()).toBe("");
	app.exports.show(true);
	expect(await app.frame()).toBe(" 1 two");
});

it("hides its numbers from the start, and for new content", async () => {
	const Hidden = svelte`
		<script>let content = $state("one"); export const set = (next) => (content = next);</script>
		<line-number showLineNumbers={false}>{#key content}<code {content} />{/key}</line-number>
	`;
	const app = await start(Hidden);
	expect(await app.frame()).toBe("one");
	app.exports.set("two");
	expect(await app.frame()).toBe("two");
});

it("destroys a second child, which it does not show, and warns of one without lines", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	const Two = svelte`
		<script>let { node = $bindable() } = $props();</script>
		{#snippet second()}<box {@attach (element) => node(element)} />{/snippet}
		<line-number><code content="one" />{@render second()}</line-number>
	`;
	let box: { renderable: LineNumberRenderable } | null = null;
	const app = await start(Two, { node: (element: typeof box) => (box = element) });
	expect(await app.frame()).toBe(" 1 one");
	expect(warn.mock.calls[0]![0]).toContain("<line-number> shows an element with lines of text");
	const object = box!.renderable;
	expect(object.isDestroyed).toBe(false);
	await app.unmount();
	flushSync();
	expect(object.isDestroyed).toBe(true);
	warn.mockRestore();
});

it("keeps showing a <text> whose content is taken back", async () => {
	const Taken = svelte`
		<script>let content = $state("one"); export const set = (next) => (content = next);</script>
		<line-number><text {content}>two</text></line-number>
	`;
	const app = await start(Taken);
	expect(await app.frame()).toBe(" 1 one");
	app.exports.set(undefined);
	expect(await app.frame()).toBe(" 1 two");
});
