import { describe, expect, it } from "@rstest/core";
import * as fc from "fast-check";
import { render } from "svelte/server";

import { drawnOps } from "../../src/main-thread/first-frame.ts";
import { readMarkup } from "../../src/shared/markup.ts";
import { Op, OpReader } from "../../src/shared/messages/ops.ts";
import type { RowOps } from "../../src/shared/messages/ops.ts";
import { mountOnBackground, unmountAll } from "../helpers/background.ts";
import { compiled } from "../helpers/compile.ts";
import { drawnBy, pageOf } from "../helpers/drawn.ts";
import { generatedPages } from "../helpers/generated-pages.ts";

const TAG = "\uE000";

/** The page `markup` draws, as the test engine writes it. */
function drawn(markup: string): string {
	return drawnBy(drawnOps(readMarkup(markup).root)).markup();
}

function opsOf(ops: RowOps): readonly unknown[] {
	return "read" in ops ? ops.read() : ops;
}

/** Each made element's or text's id with its tag or text, in the order the ops make them. */
function made(ops: readonly unknown[]): string[] {
	const reader = new OpReader(ops);
	const nodes: string[] = [];
	while (!reader.done) {
		const op = reader.op();
		switch (op) {
			case Op.CreateElement:
			case Op.CreateText:
				nodes.push(`${reader.id()} ${JSON.stringify(reader.text())}`);
				break;
			case Op.SetAttribute:
			case Op.SetAttributeJson:
				reader.id();
				reader.text();
				reader.value();
				break;
			case Op.SetRowAttribute:
				reader.id();
				reader.text();
				reader.value();
				break;
			case Op.SetFirstValue:
			case Op.SetMainThreadRef:
			case Op.SetGesture:
				reader.id();
				reader.value();
				break;
			case Op.SetMainThreadEvent:
				reader.id();
				reader.event();
				reader.json();
				break;
			case Op.Listen:
				reader.id();
				reader.text();
				reader.text();
				break;
			case Op.Insert:
				reader.id();
				reader.id();
				reader.id();
				break;
			case Op.Row:
				reader.id();
				nodes.push(...made(opsOf(reader.rowOps())));
				break;
			default:
				throw new Error(`The first frame wrote op ${op}.`);
		}
	}
	return nodes;
}

describe("The markup reader", () => {
	it("makes the elements and texts the markup holds, numbered in document order", () => {
		const { root, nextId } = readMarkup(
			`<!--[--><view class="a"><text>t</text><image ${TAG}src="i"></image></view><!--]-->`,
		);
		const ops = drawnOps(root);

		expect(made(ops)).toEqual(['2 "view"', '3 "text"', '4 "t"', '5 "image"']);
		expect(nextId).toBe(6);
		expect(drawnBy(ops).markup()).toBe(
			'<view class="a"><text>t</text><image src="i"></image></view>',
		);
	});

	it("unescapes what Svelte's server escapes: & and < in texts, and \" too in attributes", () => {
		expect(
			drawn(
				`<view ${TAG}title="a &amp; &quot;b&quot; &lt;c"><text>1 &lt; 2 &amp; 3 > 0</text></view>`,
			),
		).toBe('<view title="a & "b" <c"><text>1 < 2 & 3 > 0</text></view>');
	});

	it("makes a text for each run between comments, as the client makes a node for each", () => {
		const ops = drawnOps(readMarkup("<text>a<!---->b<!---->c</text>").root);

		expect(made(ops)).toEqual(['2 "text"', '3 "a"', '4 "b"', '5 "c"']);
	});

	it("makes no text outside a text element, as the background gives it no element", () => {
		const ops = drawnOps(readMarkup("<view> <text> </text>x</view>").root);

		expect(made(ops)).toEqual(['2 "view"', '3 "text"', '4 " "']);
	});

	it("closes an element HTML calls void, which Svelte writes without an end tag", () => {
		expect(
			drawn(`<view><input ${TAG}type="t"><text>after</text><input ${TAG}value="x"/></view>`),
		).toBe(
			'<view><input type="t"></input><text>after</text><input default-value="x"></input></view>',
		);
	});

	it("agrees with Svelte's server on which elements end without an end tag", async () => {
		const htmlVoid = ["area", "base", "br", "col", "command", "embed", "hr", "img", "input"];
		const moreVoid = ["keygen", "link", "meta", "param", "source", "track", "wbr"];
		const lynx = [
			"view",
			"text",
			"image",
			"list",
			"list-item",
			"scroll-view",
			"textarea",
			"x-input",
		];
		const names = [...htmlVoid, ...moreVoid, ...lynx];
		const files = {
			"Page.svelte": `<script>const names = ${JSON.stringify(names)};</script><view>{#each names as name}<svelte:element this={name} />{/each}</view>`,
		};
		const { body } = await render(compiled(files, "server"));
		const engine = drawnBy(drawnOps(readMarkup(body).root));

		const [view] = engine.inspect(engine.page).children;
		expect(view?.children.map((child) => child.tag)).toEqual(names);
	});

	it("makes Svelte's style wrapper a view, as the background does", () => {
		expect(drawn('<svelte-css-wrapper style="--x: 1"><text>t</text></svelte-css-wrapper>')).toBe(
			'<view style="--x: 1"><text>t</text></view>',
		);
	});

	it("gives tagged values back their types, an object as JSON, and skips names the build left for CSS", () => {
		const engine = drawnBy(
			drawnOps(
				readMarkup(
					`<list ${TAG}span-count="${TAG}2" ${TAG}enable="${TAG}false" ${TAG}item="${TAG}{&quot;a&quot;:1}" ${TAG}name="${TAG}${TAG}x" ${TAG}label="2" title="for Svelte's CSS"></list>`,
				).root,
			),
		);
		const list = engine.find((element) => element.tag === "list");

		expect(Object.fromEntries(list?.attributes ?? [])).toEqual({
			"span-count": 2,
			enable: false,
			item: { a: 1 },
			name: `${TAG}x`,
			label: "2",
		});
	});

	it("ends a list's row at its own end tag, whatever it holds", () => {
		const inner = '<list><list-item !item-key="i"></list-item></list><list-item-x></list-item-x>';
		const row = (key: string): string => {
			return `<list-item !item-key="${key}">${inner}</list-item>`.replaceAll("!", TAG);
		};
		const { root } = readMarkup(`<list>${row("a")}${row("b")}</list><view></view>`);

		expect(root.children.map(({ tag }) => tag)).toEqual(["list", "view"]);
		expect(root.children[0]?.children.map(({ unread }) => unread)).toEqual([
			inner.replaceAll("!", TAG),
			inner.replaceAll("!", TAG),
		]);
	});

	it("draws what the background's mount draws, on any page, with ids in document order", async () => {
		await fc.assert(
			fc.property(
				generatedPages({ promises: false, differences: false, typed: true }),
				async ({ files }) => {
					const { ops: written } = mountOnBackground(files, { asBuilt: true });
					const mountOps = [...written];
					unmountAll();
					const { body } = await render(compiled(files, "server", { asBuilt: true }));
					const ops = drawnOps(readMarkup(body).root);

					const drawnNodes = made(ops).map((node) => node.split(" "));
					expect(drawnNodes.map(([, name]) => name)).toEqual(
						made(mountOps).map((node) => node.split(" ")[1]),
					);
					const drawnIds = drawnNodes.map(([id]) => Number(id));
					expect(drawnIds).toEqual([...new Set(drawnIds)].sort((a, b) => a - b));
					const [read, mounted] = [drawnBy(ops), drawnBy(mountOps)];
					expect(pageOf(read)).toEqual(pageOf(mounted));
				},
			),
			{ numRuns: 300 },
		);
	});
});
