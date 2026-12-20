import { afterEach, describe, expect, it } from "@rstest/core";
import fc from "fast-check";
import { flushSync } from "svelte";
import { render } from "svelte/server";

import type { ElementNode } from "../../src/elements/element-node.bts.ts";
import type { ElementTreeBackground } from "../../src/elements/element-tree.bts.ts";
import { Op, ROOT_ID } from "../../src/elements/ops.ts";
import type { TreeNode } from "../../src/elements/tree-node.bts.ts";
import { takeOver } from "../../src/first-frame/handover.bts.ts";
import { drawnOps, readMarkup, readRow } from "../../src/first-frame/markup.ts";
import type { DrawnNode } from "../../src/first-frame/markup.ts";
import { pageGoneError } from "../../src/page/waiting-calls.ts";
import { mountOnBackground, unmountAll } from "../kit/kit-background.ts";
import type { BackgroundMount, MountOptions } from "../kit/kit-background.ts";
import { compiled } from "../kit/kit-compile.ts";
import type { SourceFiles } from "../kit/kit-compile.ts";
import { drawnBy, pageOf } from "../kit/kit-drawn.ts";
import { generatedPages } from "../kit/kit-generated-pages.ts";
import { reactiveProps } from "../kit/kit-props.svelte.ts";
import { settled } from "../kit/kit-settled.ts";

afterEach(unmountAll);

const page = (markup: string, script = ""): SourceFiles => ({
	"Page.svelte": `<script>\n${script}\n</script>\n\n${markup}`,
});

async function firstFrame(files: SourceFiles, props = {}): Promise<string> {
	const App = compiled(files, "server", { asBuilt: true });
	const { body } = await render(App, { props });
	return body;
}

/** `files` mounted behind a first frame, its effects run, as it is when the first frame arrives. */
function mountBehindFrame(files: SourceFiles, options: MountOptions = {}): BackgroundMount {
	const mount = mountOnBackground(files, { asBuilt: true, waits: true, ...options });
	flushSync();
	expect(mount.ops).toEqual([]);
	return mount;
}

/** The page on screen: the first frame's elements with the background's ops applied to them. */
function onScreen(markup: string, mount: BackgroundMount): unknown {
	return pageOf(drawnBy([...drawnOps(readMarkup(markup, ROOT_ID + 1).root), ...mount.ops]));
}

/** Takes over `markup`, and matches what its rows hold as the page does when idle. */
function takeOverAll(tree: ElementTreeBackground, markup: string): void {
	takeOver(tree, markup);
	while (tree.hasRowsToMatch) {
		tree.matchNextRow();
	}
}

/** The ids of what is under `node` in the first frame, in document order. */
function drawnIds({ tag, children }: DrawnNode): number[] {
	return children.flatMap((child) => {
		const row = tag === "list" ? [{ ...child, children: readRow(child) }] : [child];
		return row.flatMap((each) => [each.id, ...drawnIds(each)]);
	});
}

function plainMount(files: SourceFiles, props = {}): unknown {
	const mount = mountOnBackground(files, { asBuilt: true, props });
	flushSync();
	return pageOf(drawnBy(mount.ops));
}

/** The ids the background knows its Lynx elements by, in document order. */
function ids(node: TreeNode, into: number[] = []): number[] {
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		if (child.elementId !== 0) {
			into.push(child.elementId);
		}
		ids(child, into);
	}
	return into;
}

describe("The handover", () => {
	it("sends nothing when both copies wrote the same page, and keeps every element", async () => {
		await fc.assert(
			fc.asyncProperty(
				generatedPages({ promises: false, differences: false, typed: true }),
				async ({ files }) => {
					const markup = await firstFrame(files);
					const mount = mountBehindFrame(files);
					takeOverAll(mount.tree, markup);

					expect(mount.ops).toEqual([]);
					const { root, nextId } = readMarkup(markup, ROOT_ID + 1);
					expect(ids(mount.root)).toEqual(drawnIds(root));
					expect(Math.max(...drawnIds(root), 0)).toBeLessThan(nextId);
					unmountAll();
				},
			),
			{ numRuns: 300 },
		);
	});

	it("shows what a plain mount shows, whatever the first frame drew", async () => {
		const pages = generatedPages({ promises: true, differences: true, typed: true });
		await fc.assert(
			fc.asyncProperty(pages, pages, fc.boolean(), async (drawn, mounted, same) => {
				const markup = await firstFrame(same ? mounted.files : drawn.files);
				const mount = mountBehindFrame(mounted.files);
				takeOverAll(mount.tree, markup);

				expect(onScreen(markup, mount)).toEqual(plainMount(mounted.files));
				unmountAll();
			}),
			{ numRuns: 500 },
		);
	});

	it("changes only what differs: a value, a text, an attribute the background doesn't have", async () => {
		const files = page(
			"<view title={where} {...extra}><text>{where}</text><image src={'i'} /></view>",
			"let { where, extra } = $props();",
		);
		const markup = await firstFrame(files, { where: "main", extra: { loose: true } });
		const mount = mountBehindFrame(files, { props: { where: "background", extra: {} } });
		takeOver(mount.tree, markup);

		expect(mount.ops).toEqual(
			[
				[Op.SetAttribute, 2, "title", "background"],
				[Op.SetAttribute, 2, "loose", null],
				[Op.SetText, 4, "background"],
			].flat(),
		);
	});

	it("leaves what a list's rows hold for later", async () => {
		const files = page(
			"<list>{#each rows as row (row)}<list-item item-key={row}><text>{row}</text></list-item>{/each}</list>",
			"let { rows } = $props();",
		);
		const props = { rows: ["a", "b"] };
		const markup = await firstFrame(files, props);
		const mount = mountBehindFrame(files, { props });
		takeOver(mount.tree, markup);

		const { children } = readMarkup(markup, ROOT_ID + 1).root.children[0] ?? { children: [] };
		expect(ids(mount.root)).toEqual([2, ...children.map(({ id }) => id)]);
		mount.tree.matchNextRow();
		expect(ids(mount.root)).toHaveLength(5);
		mount.tree.matchNextRow();
		expect(ids(mount.root)).toHaveLength(7);
		expect(mount.tree.hasRowsToMatch).toBe(false);
		expect(mount.ops).toEqual([]);
	});

	it("inserts and removes only the children that differ, and keeps those around them", async () => {
		const files = page(
			"<view><text>a</text>{#if on}<view><image /></view>{:else}<list /><list />{/if}<text>b</text></view>",
			"let { on } = $props();",
		);
		const markup = await firstFrame(files, { on: true });
		const mount = mountBehindFrame(files, { props: { on: false } });
		takeOver(mount.tree, markup);

		const engine = drawnBy([...drawnOps(readMarkup(markup, ROOT_ID + 1).root), ...mount.ops]);
		expect(engine.markup()).toBe(
			"<view><text>a</text><list></list><list></list><text>b</text></view>",
		);
		expect(ids(mount.root).filter((id) => id < 9)).toEqual([2, 3, 4, 7, 8]);
	});

	it("sends later changes as any page does, with ids above the first frame's", async () => {
		const files = page(
			"<view>{#each rows as row (row)}<text>{row}</text>{/each}</view>",
			"let { rows } = $props();",
		);
		const markup = await firstFrame(files, { rows: ["a", "b"] });
		const props = reactiveProps({ rows: ["a", "b"] });
		const mount = mountBehindFrame(files, { props });
		takeOver(mount.tree, markup);
		expect(mount.ops).toEqual([]);

		props.rows = ["b", "c"];
		flushSync();

		expect(onScreen(markup, mount)).toEqual(plainMount(files, { rows: ["b", "c"] }));
		expect(ids(mount.root)).toEqual([2, 5, 6, 7, 8]);
	});

	it("sends what code asked an element while the page waited, and the styles it set", async () => {
		const files = page("<view {@attach keep}></view>", "let { keep } = $props();");
		const markup = await firstFrame(files, { keep: () => {} });
		let asked: Promise<unknown> = Promise.resolve();
		const keep = (element: ElementNode): void => {
			element.setStyleProperty("color", "red");
			asked = element.invoke("boundingClientRect");
		};
		const mount = mountBehindFrame(files, { props: { keep } });
		takeOver(mount.tree, markup);

		expect(mount.ops).toEqual(
			[
				[Op.SetStyles, 2, { color: "red" }],
				[Op.Hold, 2],
				[Op.Invoke, 2, 1, "boundingClientRect", "{}"],
			].flat(),
		);
		mount.calls.settle({ t: "reply", call: 1, ok: true, json: '"answer"' });
		expect(await asked).toBe("answer");
	});

	it("rejects what code asked an element that left before the handover", async () => {
		const files = page("{#if on}<view {@attach keep}></view>{/if}", "let { keep, on } = $props();");
		const markup = await firstFrame(files, { keep: () => {}, on: true });
		let asked: Promise<unknown> = Promise.resolve();
		const props = reactiveProps({
			keep: (element: ElementNode) => {
				asked = element.invoke("boundingClientRect");
			},
			on: true,
		});
		const mount = mountBehindFrame(files, { props });
		const answer = settled(asked);
		props.on = false;
		flushSync();
		takeOver(mount.tree, markup);

		expect(await answer).toEqual({
			error: new Error("<view> left the page before Lynx could be asked."),
		});
		expect(
			drawnBy([...drawnOps(readMarkup(markup, ROOT_ID + 1).root), ...mount.ops]).markup(),
		).toBe("");
	});

	it("rejects what code asked when the page closes before the handover", async () => {
		const files = page("<view {@attach keep}></view>", "let { keep } = $props();");
		let asked: Promise<unknown> = Promise.resolve();
		const keep = (element: ElementNode): void => {
			asked = element.invoke("boundingClientRect");
		};
		const mount = mountBehindFrame(files, { props: { keep } });
		const answer = settled(asked);
		mount.calls.abandon();

		expect(await answer).toEqual({ error: pageGoneError() });
	});

	it("leaves out a value that can't cross, and hands the rest over", async () => {
		const files = page("<view item={a}><text>{b}</text></view>", "let { a, b } = $props();");
		const cyclic: Record<string, unknown> = {};
		cyclic["itself"] = cyclic;
		const markup = await firstFrame(files, { a: null, b: "main" });
		const mount = mountBehindFrame(files, {
			props: { a: cyclic, b: "background" },
			leavesOut: true,
		});
		takeOver(mount.tree, markup);

		expect(mount.leftOut.map(({ message }) => message)).toEqual([
			expect.stringContaining("<view item>: the value can't cross to the main thread. TypeError"),
		]);
		expect(mount.ops).toEqual([Op.SetText, 4, "background"]);
	});

	const text = "<&\"'\u2028\uE000\uE001😀\n\t";
	const branch = "{#if a}<view><text>x</text></view>{/if}";
	it.each<[string, string, object, object]>([
		["an empty first frame", branch, { a: false }, { a: true }],
		["a page the background left empty", branch, { a: true }, { a: false }],
		["a number where there was the same text", "<view title={a} />", { a: "2" }, { a: 2 }],
		["false, then no value", "<view flatten={a} title={a} />", { a: false }, { a: undefined }],
		["an object that changed inside", "<view item={a} />", { a: { x: [1] } }, { a: { x: [2] } }],
		[
			"id, class, data and style that went",
			"<view {...a} />",
			{ a: { id: "i", class: "c", "data-k": 1, style: "color: red" } },
			{ a: {} },
		],
		["special characters", "<view title={a}><text>{a}</text></view>", { a: "" }, { a: text }],
	])("shows what a plain mount shows after %s", async (_, markup, main, background) => {
		const files = page(markup, "let { a } = $props();");
		const drawn = await firstFrame(files, main);
		const mount = mountBehindFrame(files, { props: { ...background } });
		takeOver(mount.tree, drawn);

		expect(onScreen(drawn, mount)).toEqual(plainMount(files, background));
	});

	it("sends nothing for special characters both copies wrote", async () => {
		const files = page("<view title={a}><text>{a}</text></view>", "let { a } = $props();");
		const mount = mountBehindFrame(files, { props: { a: text } });
		takeOver(mount.tree, await firstFrame(files, { a: text }));

		expect(mount.ops).toEqual([]);
	});

	it("shows data that changed while the page waited", async () => {
		const files = page(
			"<view title={a}>{#each rows as row (row)}<text>{row}</text>{/each}{#if a}<image />{/if}</view>",
			"let { a, rows } = $props();",
		);
		const before = { a: true, rows: [1, 2, 3] };
		const after = { a: false, rows: [3, 1, 4, 5] };
		const markup = await firstFrame(files, before);
		const props = reactiveProps({ ...before });
		const mount = mountBehindFrame(files, { props });
		Object.assign(props, after);
		flushSync();
		takeOver(mount.tree, markup);

		expect(onScreen(markup, mount)).toEqual(plainMount(files, after));
	});
});
