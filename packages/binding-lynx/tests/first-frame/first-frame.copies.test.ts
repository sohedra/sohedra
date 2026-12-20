import { afterEach, describe, expect, it } from "@rstest/core";
import fc from "fast-check";
import { flushSync } from "svelte";
import { render } from "svelte/server";

import { attributeText } from "../../src/elements/attribute-values.ts";
import { ElementNode } from "../../src/elements/element-node.bts.ts";
import type { TreeNode } from "../../src/elements/tree-node.bts.ts";
import { mountOnBackground, treeText, unmountAll } from "../kit/kit-background.ts";
import { compiled } from "../kit/kit-compile.ts";
import type { SourceFiles } from "../kit/kit-compile.ts";
import { generatedPages } from "../kit/kit-generated-pages.ts";
import { serverItems } from "../kit/kit-markup.ts";
import type { MarkupItem } from "../kit/kit-markup.ts";

afterEach(unmountAll);

/** The ids of the nodes with a Lynx element, in document order. */
function ids(node: TreeNode, into: number[] = []): number[] {
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		if (child.elementId !== 0) {
			into.push(child.elementId);
		}
		ids(child, into);
	}
	return into;
}

function items(node: TreeNode, into: MarkupItem[] = []): MarkupItem[] {
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		if (child instanceof ElementNode) {
			const attributes: Record<string, string> = {};
			for (const [name, value] of child.attributes) {
				const text = attributeText(value);
				if (text !== null) {
					attributes[name] = text;
				}
			}
			into.push({ kind: "element", tag: child.tag, attributes });
		} else if (child.kind === "text" && child.elementId !== 0) {
			into.push({ kind: "text", text: child.text });
		}
		items(child, into);
	}
	return into;
}

async function writtenByServer(files: SourceFiles): Promise<MarkupItem[]> {
	const { body } = await render(compiled(files, "server"));
	return serverItems(body);
}

const page = (markup: string, script = ""): SourceFiles => ({
	"Page.svelte": `<script>\n${script}\n</script>\n\n${markup}`,
});

describe("First frame: the two copies at the end of the mount", () => {
	it("numbers the nodes in document order, with no gaps, when no block waits for a promise", () => {
		fc.assert(
			fc.property(generatedPages({ promises: false, differences: true }), ({ files }) => {
				const numbered = ids(mountOnBackground(files).root);
				unmountAll();
				expect(numbered).toEqual(numbered.map((_, index) => index + 2));
			}),
			{ numRuns: 300 },
		);
	});

	it("has the elements, attribute values and texts the server writes, when nothing differs by design", async () => {
		await fc.assert(
			fc.asyncProperty(
				generatedPages({ promises: false, differences: false }),
				async ({ files }) => {
					const mounted = items(mountOnBackground(files).root);
					unmountAll();
					expect(mounted).toEqual(await writtenByServer(files));
				},
			),
			{ numRuns: 300 },
		);
	});

	it("sets a class with a class: directive after the style, which the server writes first", () => {
		const files = page('<view class="e" class:f={false} style="height: 2px"></view>');
		expect(treeText(mountOnBackground(files).root)).toBe(
			'<view#2 style="height: 2px" class="e"></view>',
		);
	});

	it("has no branch of an await on a promise yet, and numbers it after what follows at the flush", () => {
		const files = page(
			"<view>{#await waited}<text>p</text>{:then}<text>d</text>{/await}<text>t</text></view>",
			'const waited = Promise.resolve("W");',
		);
		const { root } = mountOnBackground(files);
		expect(treeText(root)).toBe('<view#2><text#3>"t"#4</text></view>');
		flushSync();
		expect(treeText(root)).toBe('<view#2><text#5>"p"#6</text><text#3>"t"#4</text></view>');
	});
});
