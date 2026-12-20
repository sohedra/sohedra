import path from "node:path";

import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync, mount, unmount } from "svelte";

import { ElementNode } from "../../src/elements/element-node.bts.ts";
import renderer from "../../src/elements/renderer.bts.ts";
import { endPages, mountPage } from "../kit/kit-page.ts";
import { renderOnServer, svelteEntry } from "../kit/kit-server.ts";
import type { ServerResult } from "../kit/kit-server.ts";
import Case from "./fixtures/contract-case.svelte";
import Effects from "./fixtures/contract-effects.svelte";
import PropsId from "./fixtures/contract-props-id.svelte";
import Whitespace from "./fixtures/contract-whitespace.svelte";

afterEach(endPages);

const fixture = (name: string): string => path.resolve(`tests/first-frame/fixtures/${name}.svelte`);

function body(rendered: ServerResult | undefined): string {
	if (rendered === undefined || !("body" in rendered)) {
		throw new Error(`No markup: ${JSON.stringify(rendered)}`);
	}
	return rendered.body;
}

// One child process renders every server copy the tests read.
const [
	blocksOn,
	blocksOff,
	values,
	attributeCase,
	runtime,
	boundary,
	boundaryTransformed,
	propsId,
	whitespace,
	handler,
] = renderOnServer([
	{ file: fixture("contract-blocks"), props: { on: true, items: ["x", "y"] } },
	{ file: fixture("contract-blocks"), props: { on: false, items: [] } },
	{ file: fixture("contract-values"), props: { text: "a & b \" c < d > e ' \uE000t" } },
	{ file: fixture("contract-case") },
	{ file: fixture("contract-runtime") },
	{ file: fixture("contract-boundary") },
	{ file: fixture("contract-boundary"), transformError: true },
	{ file: fixture("contract-props-id") },
	{ file: fixture("contract-whitespace") },
	{ file: fixture("contract-handler") },
]);

describe("First frame: Svelte's behavior it relies on", () => {
	describe("the server copy", () => {
		it("resolves `svelte` to the server runtime only without the custom-renderer condition", () => {
			expect(svelteEntry([])).toMatch(/\/svelte\/src\/index-server\.js$/);
			expect(svelteEntry(["svelte-custom-renderer"])).toMatch(/\/svelte\/src\/index-client\.js$/);
			expect(body(runtime)).toBe("<!--[--><text>dark</text><!--]-->");
		});

		it("marks blocks: the root, an if branch by index, else as -1, an each", () => {
			expect(body(blocksOn)).toBe(
				"<!--[--><view><!--[0--><text>yes</text><!--]--><!--[--><text>x</text><text>y</text><!--]--></view><!--]-->",
			);
			expect(body(blocksOff)).toBe(
				"<!--[--><view><!--[-1--><text>no</text><!--]--><!--[--><!--]--></view><!--]-->",
			);
		});

		it('escapes only & " < in attributes and & < in text, and keeps U+E000', () => {
			expect(body(values)).toBe(
				'<!--[--><view span-count="2" sticky="false" data-info="[object Object]" ' +
					'title="a &amp; b &quot; c &lt; d > e \' \uE000t">a &amp; b " c &lt; d > e \' \uE000t</view><!--]-->',
			);
		});

		it("writes numbers and false as text, an object as [object Object], and leaves null and undefined out", () => {
			const markup = body(values);
			expect(markup).toContain('span-count="2"');
			expect(markup).toContain('sticky="false"');
			expect(markup).toContain('data-info="[object Object]"');
			expect(markup).not.toContain("hidden");
			expect(markup).not.toContain("gone");
		});

		it("writes a handler as its source", () => {
			expect(body(handler)).toBe('<!--[--><view bindtap="() => {}"></view><!--]-->');
		});

		it("keeps an attribute's case on SVG-named tags and lowercases it on the rest", () => {
			expect(body(attributeCase)).toBe(
				'<!--[--><view capInsets="a"></view> <text idSelector="b">t</text> <image capInsets="c"></image> ' +
					'<list capinsets="d"></list> <scroll-view capinsets="e"></scroll-view><!--]-->',
			);
		});

		it("drops whitespace between list and list-item tags", () => {
			expect(body(whitespace)).toBe(
				'<!--[--><list><list-item item-key="a"><text>a</text></list-item></list><!--]-->',
			);
		});

		it("throws from a boundary without transformError, and draws its failed snippet with it", () => {
			expect(boundary).toEqual({ error: "boom" });
			expect(body(boundaryTransformed)).toBe(
				'<!--[--><!--[?"boom"--><text>failed: boom</text><!--]--><!--]-->',
			);
		});

		it("gives $props.id() an s prefix and marks it", () => {
			expect(body(propsId)).toBe('<!--[--><!--$s1--><text id="s1">id</text><!--]-->');
		});
	});

	describe("the client copy", () => {
		it("runs onMount and effects only when they flush, not inside mount", () => {
			const log: string[] = [];
			const app = mount(Effects, {
				target: new ElementNode("view"),
				props: { log },
				renderer,
			});
			expect(log).toEqual([]);
			flushSync();
			expect(log).toEqual(["onMount", "effect"]);
			void unmount(app);
		});

		it("gives $props.id() a c prefix", () => {
			const page = mountPage(PropsId, {});
			expect(page.engine.find((element) => element.tag === "text")?.id).toMatch(/^c/);
		});

		it("keeps an attribute's case on every tag, unlike the server", () => {
			const page = mountPage(Case, {});
			const names = (tag: string): string[] => [
				...(page.engine.find((element) => element.tag === tag)?.attributes.keys() ?? []),
			];
			expect(names("view")).toContain("capInsets");
			expect(names("text")).toContain("idSelector");
			expect(names("image")).toContain("capInsets");
			expect(names("list")).toContain("capInsets");
			expect(names("scroll-view")).toContain("capInsets");
		});

		it("has no whitespace between list and list-item tags", () => {
			const page = mountPage(Whitespace, {});
			expect(page.markup()).toBe('<list><list-item item-key="a"><text>a</text></list-item></list>');
		});
	});
});
