import { BoxRenderable, InputRenderable, TextRenderable } from "@opentui/core";
import type { RenderContext, TextOptions } from "@opentui/core";
import { on } from "svelte/events";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { extend } from "../../../src/index.ts";
import { start } from "../../helpers/app.ts";

type Format = (value: number) => string;

/** Draws what its callback answers, asked when it is made and by `value` later. */
class Formatted extends TextRenderable {
	onFormat?: Format;
	#value = 0;
	constructor(
		context: RenderContext,
		{ onFormat, value, ...options }: TextOptions & { onFormat?: Format; value: number },
	) {
		super(context, options);
		if (onFormat) {
			this.onFormat = onFormat;
		}
		this.value = value;
	}
	set value(value: number) {
		this.#value = value;
		this.content = String(this.onFormat?.(value));
	}
	get value(): number {
		return this.#value;
	}
}

beforeAll(() => {
	extend({ "x-format": Formatted, "x-asking": class extends InputRenderable {} });
});

const App = svelte`
	<script>
		let { format, way, attach = () => {} } = $props();
		let own = $state.raw(format);
		let value = $state(1);
		const spread = $derived({ onFormat: own });
		export const set = (next) => (own = next);
		export const ask = () => (value += 1);
	</script>
	{#if way === "prop"}<x-format onFormat={format} {value} />
	{:else if way === "state"}<x-format onFormat={own} {value} {@attach attach} />
	{:else if way === "spread"}<x-format {...spread} {value} />
	{:else}<svelte:element this={"x-format"} onFormat={own} {value} />{/if}
`;

describe("the answer of a callback of an app's own element", () => {
	it.each(["prop", "state", "spread", "tag"])("reaches its class (%s)", async (way) => {
		const app = await start(App, { way, format: (value: number) => `<${value}>` });
		expect(await app.frame()).toBe("<1>");
		app.exports.ask();
		expect(await app.frame()).toBe("<2>");
		if (way === "prop") return;
		app.exports.set((value: number) => `[${value}]`);
		app.exports.ask();
		expect(await app.frame()).toBe("[3]");
		app.exports.set(undefined);
		app.exports.ask();
		expect(await app.frame()).toBe("undefined");
	});

	it("is kept beside a listener that only listens", async () => {
		const heard = vi.fn();
		const attach = (node: never): (() => void) => on(node, "Format", heard as never);
		const app = await start(App, { way: "state", attach, format: (value: number) => `<${value}>` });
		app.exports.ask();
		expect(await app.frame()).toBe("<2>");
		expect(heard).toHaveBeenCalledWith(2);
	});
});

it("an event OpenTUI emits is still heard once, by each listener, and stops when taken back", async () => {
	const [first, second] = [vi.fn(), vi.fn()];
	const Typed = svelte`
		<script>
			let { first, attach } = $props();
			let heard = $state.raw(first);
			export const stop = () => (heard = undefined);
		</script>
		<x-asking focused width={9} onInput={heard} onSubmit={first} {@attach attach} />
	`;
	const attach = (node: never): (() => void) => on(node, "Input", second as never);
	const app = await start(Typed, { first, attach });
	await app.setup.mockInput.typeText("a");
	expect(first).toHaveBeenCalledExactlyOnceWith("a");
	expect(second).toHaveBeenCalledExactlyOnceWith("a");
	app.exports.stop();
	await app.frame();
	await app.setup.mockInput.typeText("b");
	expect(first).toHaveBeenCalledOnce();
	expect(second).toHaveBeenCalledTimes(2);
});

it("a written element of OpenTUI refuses an event it has not, through <svelte:element> too", async () => {
	const Box = svelte`<svelte:element this={"box"} {...{ onHighlight: () => [] }} />`;
	await expect(start(Box)).rejects.toMatchObject({ code: "unknown_event" });
	expect(BoxRenderable.prototype).not.toHaveProperty("onHighlight");
});
