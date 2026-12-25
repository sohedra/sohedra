import type { TextRenderable } from "@opentui/core";
import { describe, expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";

describe("a line break of the source between two values is a space", () => {
	it("beside a comment", async () => {
		const Values = svelte`<text>{1}<!-- c -->
			{2}</text>`;
		expect(await (await start(Values)).frame()).toBe("1 2");
	});

	it("beside a declaration", async () => {
		const Values = svelte`<text>{1}
			{const three = 3}{2}{three}</text>`;
		expect(await (await start(Values)).frame()).toBe("1 23");
	});

	it("beside a snippet", async () => {
		const Values = svelte`<text>{1}
			{#snippet x()}x{/snippet}{2}{@render x()}</text>`;
		expect(await (await start(Values)).frame()).toBe("1 2x");
	});
});

describe("the white space beside a <br> goes", () => {
	const lines = async (component: Parameters<typeof start>[0]): Promise<string[]> => {
		const app = await start(component);
		return (await app.frame()).split("\n");
	};

	it("on both sides, in a text and in a loose one", async () => {
		const Both = svelte`
			<text>
				one <br />
				two
				<br /> <br />
				three
			</text>
			<box>
				four
				<br />
				five
			</box>
		`;
		expect(await lines(Both)).toEqual(["one", "two", "", "three", "four", "five"]);
	});

	it("past a comment, a declaration and a snippet, which draw nothing", async () => {
		const Past = svelte`
			<text>
				a<br /> <!-- c -->
				b<br />
				{const c = "c"}
				{c}<br />
				{#snippet d()}d{/snippet}
				{@render d()}<br />
				{#if true}
					e
				{/if}
			</text>
		`;
		expect(await lines(Past)).toEqual(["a", "b", "c", "d", "e"]);
	});

	it("where an inline element begins or ends with the break", async () => {
		const Inside = svelte`<text><b>a<br /></b>
			b<i>c<b><br /> </b></i> d</text>`;
		expect(await lines(Inside)).toEqual(["a", "bc", "d"]);
	});

	it("before the break too, where a background would show it", async () => {
		const Before = svelte`<text wrapMode="none">a
			<br /></text><text>{"b"} <b><br />c</b></text>`;
		const app = await start(Before);
		await app.frame();
		const texts = app.setup.renderer.root.getChildren() as TextRenderable[];
		expect(texts.map(({ plainText }) => plainText)).toEqual(["a\n", "b\nc"]);
	});

	it("but not the text of a value, nor beside a block that may draw it or not", async () => {
		const Kept = svelte`<text>a<br />{" b "}<br />{#if false}<br />{/if} c</text>`;
		expect(await lines(Kept)).toEqual(["a", " b", " c"]);
	});

	it('nor in whiteSpace="pre"', async () => {
		const Pre = svelte`<text whiteSpace="pre">a <br />
 b</text>`;
		expect(await lines(Pre)).toEqual(["a", "", " b"]);
	});
});

it('whiteSpace="pre" holds on <svelte:element>', async () => {
	const Pre = svelte`<svelte:element this={"text"} whiteSpace="pre">a
   b</svelte:element>`;
	expect(await (await start(Pre)).frame()).toBe("a\n   b");
});

describe("a callback whose answer counts", () => {
	// Boundary: a code's renderable has the callback as an option.
	const onHighlightOf = (app: Awaited<ReturnType<typeof start>>): unknown =>
		(app.setup.renderer.root.getChildren()[0] as unknown as { onHighlight?: unknown }).onHighlight;

	it("comes from a spread that is read once", async () => {
		const Spread = svelte`
			<script>let { options } = $props();</script>
			<code content="a" {...options()} />
		`;
		const onHighlight = (): unknown[] => [];
		const options = vi.fn(() => ({ onHighlight }));
		const app = await start(Spread, { options });
		expect(options).toHaveBeenCalledOnce();
		expect(onHighlightOf(app)).toBe(onHighlight);
	});

	it("is the last one written, as with any attribute", async () => {
		const Last = svelte`
			<script>let { spread, own } = $props();</script>
			<code content="a" {...spread} onHighlight={own} />
		`;
		const First = svelte`
			<script>let { spread, own } = $props();</script>
			<code content="a" onHighlight={own} {...spread} />
		`;
		const own = (): unknown[] => [];
		const other = (): unknown[] => [];
		const both = { own, spread: { onHighlight: other } };
		expect(onHighlightOf(await start(Last, both))).toBe(own);
		expect(onHighlightOf(await start(First, both))).toBe(other);
		expect(onHighlightOf(await start(First, { own, spread: undefined }))).toBe(own);
		const taken = await start(Last, { spread: { onHighlight: other } });
		expect(onHighlightOf(taken)).toBeUndefined();
	});
});
