import { describe, expect, it } from "vitest";

import { start } from "../../helpers/app.ts";

it("the line breaks and indentation of the source are single spaces", async () => {
	const Prose = svelte`
		<text>
			A sentence that goes on
			in the next line, <b>with
			bold</b> words.
		</text>
		<box>
			loose
			text
		</box>
	`;
	const app = await start(Prose, {}, { width: 70 });
	expect(await app.frame()).toBe(
		"A sentence that goes on in the next line, with bold words.\nloose text",
	);
});

it("a line break between two expressions is a space", async () => {
	const Values = svelte`
		<text>
			{"a"}
			{"b"}
		</text>
	`;
	expect(await (await start(Values)).frame()).toBe("a b");
});

describe("beside a block element", () => {
	it("the line breaks of the source go from the text around it", async () => {
		const Around = svelte`
			<box>
				<text>one</text>
				two
				<text>three</text>
				<!-- four -->
				{const four = "four"}
				{#snippet five()}five{/snippet}
				<b>{four}</b>
				{@render five()}
				<text>six</text>
				{"seven"} eight
				<text>nine</text>
				{#if true}ten{/if}
			</box>
		`;
		expect(await (await start(Around, {}, { height: 12 })).frame()).toBe(
			"one\ntwo\nthree\nfour five\nsix\nseven eight\nnine\nten",
		);
	});

	it('the white space of a value stays, and all of it in whiteSpace="pre"', async () => {
		const Kept = svelte`<box>
			<text>a</text>{" b"}
			<box whiteSpace="pre"><text>c</text> d</box></box>`;
		expect(await (await start(Kept)).frame()).toBe("a\n b\nc\n d");
	});
});

it('stay as written in whiteSpace="pre", in the elements inside it too', async () => {
	const Pre = svelte`<text whiteSpace="pre">a  b
  c<b> d
e</b></text>`;
	const app = await start(Pre);
	expect(await app.frame()).toBe("a  b\n  c d\ne");
});

it("a value keeps its white space", async () => {
	const Value = svelte`<text>{"a  b\n  c"}</text>`;
	expect(await (await start(Value)).frame()).toBe("a  b\n  c");
});
