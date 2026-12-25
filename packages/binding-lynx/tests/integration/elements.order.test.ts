import { describe, expect, it } from "@rstest/core";

import type { LynxElement } from "../../src/background/elements/element-node.ts";
import { pageOf } from "../helpers/app-page.ts";

const NAMES = ["first", "inner", "last", "layer", "gone"] as const;
type Named = Record<(typeof NAMES)[number], LynxElement>;

/** The elements of a page: `first` holds `inner`, `last` comes after, `mount` mounted `layer`. */
function elements(): Named {
	// Boundary: the page below gives every name its element.
	const named = {} as Named;
	const keep = (name: keyof Named) => (element: LynxElement) => {
		named[name] = element;
	};
	const page = pageOf(
		`<view {@attach keep("first")}><view><text {@attach keep("inner")}>a</text></view></view>
		{#if shown}<view {@attach keep("gone")} />{/if}
		{#each [1, 2, 3] as n (n)}<view />{/each}
		<view {@attach keep("last")} />`,
		`import Layer from "./Layer.svelte";
		let { keep, shown } = $props();
		$effect(() => { mount(Layer, { props: { keep } }); });`,
		{ keep, shown: true },
		{
			files: {
				"Layer.svelte": `<script>const { keep } = $props();</script><view {@attach keep("layer")} />`,
			},
		},
	);
	page.update({ shown: false });
	return named;
}

describe("An element", () => {
	it("contains itself and what is in it", () => {
		const { first, inner, last, layer, gone } = elements();
		expect([first, inner].map((each) => first.contains(each))).toEqual([true, true]);
		expect([last, layer, gone, null, undefined].map((each) => first.contains(each))).toEqual([
			false,
			false,
			false,
			false,
			false,
		]);
		expect(inner.contains(first)).toBe(false);
	});

	it("sorts in the page's order, with what mount mounted last and what is gone after that", () => {
		const named = elements();
		const sorted = (names: (keyof Named)[]): (keyof Named)[] => {
			return names.sort((a, b) => named[a].compareOrder(named[b]));
		};
		expect(sorted(["gone", "layer", "last", "inner", "first"])).toEqual(NAMES);
		expect(sorted(["inner", "gone", "first", "layer", "last"])).toEqual(NAMES);
		expect(named.first.compareOrder(named.first)).toBe(0);
	});
});
