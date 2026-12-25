// The elements of a Svelte page on the engine: what each prop change leaves on the page, and which
// Lynx elements survive it.

import { describe, expect, it } from "@rstest/core";

import { compiled, inAsyncMode } from "../helpers/compile.ts";
import type { CompileOptions, LynxElement } from "../helpers/compile.ts";
import { mountPage } from "../helpers/page.ts";
import type { TestPage } from "../helpers/page.ts";
import Demo from "./fixtures/elements-demo.svelte";

type Page = TestPage<Record<string, unknown>>;

/** A page of `markup`, on the background only. */
function pageOf(
	markup: string,
	props: Record<string, unknown> = {},
	options: CompileOptions = {},
): Page {
	const script = "let { a, b, c, keep, slow } = $props();";
	const files = { "Page.svelte": `<script>${script}</script>\n\n${markup}` };
	return mountPage<Record<string, unknown>>(compiled(files, "client", options), props);
}

/** The page's first element on the engine. */
const top = (page: Page) => page.engine.inspect(page.engine.page).children[0];

/** Shows a box; an update that needs it too waits for `answer`, and one that hides it is done. */
async function heldOffscreen(): Promise<{
	readonly page: Page;
	readonly box: LynxElement;
	readonly answer: () => void;
}> {
	const kept: LynxElement[] = [];
	const answers: (() => void)[] = [];
	const page = pageOf(
		`{#if !b && a < 5}<view class={c} {@attach keep}><image></image></view>{/if}<text>{await slow(a)}</text>`,
		{
			a: 1,
			b: false,
			c: "one",
			slow: (n: number) => {
				return n === 1
					? 1
					: new Promise((resolve) => {
							answers.push(() => resolve(n));
						});
			},
			keep: (node: LynxElement) => void kept.push(node),
		},
		{ async: true },
	);
	await page.settle();
	expect(page.markup()).toBe('<view class="one"><image></image></view><text>1</text>');
	page.change({ a: 2 });
	await page.settle();
	page.change({ b: true });
	await page.settle();
	expect(page.markup()).toBe("<text>1</text>");
	const answer = (): void => {
		for (const each of answers) {
			each();
		}
	};
	return { page, box: kept[0]!, answer };
}

describe("Elements", () => {
	describe("a first patch", () => {
		it("shows the page's elements with their attributes and text", () => {
			const page = mountPage(Demo, { cls: "card", show: true, label: "Hi", rows: ["a"] });

			expect(page.markup()).toBe(
				'<view class="card"><text class="label">Hi</text><text>a</text></view>',
			);
			expect(page.made()).toBe(5);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("a prop change", () => {
		it("updates an attribute and a text in place", () => {
			const page = mountPage(Demo, { cls: "card", show: true, label: "Hi" });
			const made = page.made();

			page.update({ cls: "card wide", label: "Bye" });

			expect(page.markup()).toBe('<view class="card wide"><text class="label">Bye</text></view>');
			expect(page.made()).toBe(made);
		});

		it("removes an attribute set to nothing", () => {
			const page = mountPage(Demo, { cls: "card" });

			page.update({ cls: "" });

			expect(page.markup()).toBe("<view></view>");
		});

		it("shows a branch, and makes it again after it was taken off", () => {
			const page = mountPage(Demo, { label: "Hi" });
			const made = page.made();

			page.update({ show: true });
			expect(page.markup()).toBe('<view><text class="label">Hi</text></view>');
			page.update({ show: false });
			expect(page.markup()).toBe("<view></view>");
			page.update({ show: true });

			expect(page.markup()).toBe('<view><text class="label">Hi</text></view>');
			// A text and its raw text, each time the branch is shown.
			expect(page.made()).toBe(made + 4);
		});

		it("moves keyed rows without making them again", () => {
			const page = mountPage(Demo, { rows: ["a", "b", "c"] });
			const made = page.made();

			page.update({ rows: ["c", "a", "b"] });

			expect(page.markup()).toBe("<view><text>c</text><text>a</text><text>b</text></view>");
			expect(page.made()).toBe(made);
			expect(page.errors()).toEqual([]);
		});

		it("makes only the rows that are new", () => {
			const page = mountPage(Demo, { rows: ["a"] });
			const made = page.made();

			page.update({ rows: ["a", "b"] });

			expect(page.markup()).toBe("<view><text>a</text><text>b</text></view>");
			expect(page.made()).toBe(made + 2);
		});
	});

	describe("an element a branch adds", () => {
		it("goes before the next element on the page, past branches that show nothing", () => {
			const page = pageOf(
				`{#if a}<first></first>{/if}{#if b}<second></second>{/if}{#if c}<third></third>{/if}<last></last>`,
			);

			page.update({ b: true });
			page.update({ a: true });

			expect(page.markup()).toBe("<first></first><second></second><last></last>");
		});

		it("gets a number that no element had before", () => {
			const page = pageOf(`{#if a}<view ontap={() => {}}></view>{/if}`, { a: true });
			const before = top(page)?.listeners[0]?.handlerName;

			page.update({ a: false });
			page.update({ a: true });

			expect(before).toBeDefined();
			expect(top(page)?.listeners[0]?.handlerName).not.toBe(before);
		});

		it("is made in the page's root, with its attributes set once", () => {
			const page = pageOf(`{#if a}<view class="{b} {c}" title={b}></view>{/if}`, {
				b: "x",
				c: "y",
			});
			expect(page.made()).toBe(0);

			page.update({ a: true });

			expect(page.markup()).toBe('<view class="x y" title="x"></view>');
			expect(top(page)?.madeIn).toBe(page.engine.inspect(page.engine.page).uid);
			expect(page.engine.calls("__SetClasses")).toBe(1);
			expect(page.engine.calls("__SetAttribute")).toBe(1);
		});
	});

	describe("an element a branch takes off", () => {
		it("is let go with every element in it", async () => {
			const kept: LynxElement[] = [];
			const page = pageOf(
				`{#if a}<view {@attach keep}><image {@attach keep}></image></view>{/if}`,
				{ a: true, keep: (node: LynxElement) => void kept.push(node) },
			);

			page.update({ a: false });

			expect(page.markup()).toBe("");
			expect(kept).toHaveLength(2);
			for (const node of kept) {
				await expect(node.invoke("scrollTo")).rejects.toThrow("isn't on the page");
			}
		});
	});

	describe("an element another update still needs", () => {
		it("keeps its Lynx element, and comes back as it is by then", async () => {
			await inAsyncMode(async () => {
				const { page } = await heldOffscreen();
				const made = page.made();

				page.change({ c: "two" });
				await page.settle();
				page.change({ b: false });
				await page.settle();

				expect(page.markup()).toBe('<view class="two"><image></image></view><text>1</text>');
				expect(page.made()).toBe(made);
				expect(page.errors()).toEqual([]);
			});
		});

		it("is let go when none needs it anymore", async () => {
			await inAsyncMode(async () => {
				const { page, box, answer } = await heldOffscreen();
				const removed = page.engine.calls("__RemoveElement");

				answer();
				await page.settle();

				expect(page.markup()).toBe("<text>2</text>");
				expect(page.engine.calls("__RemoveElement")).toBe(removed);
				await expect(box.invoke("scrollTo")).rejects.toThrow("isn't on the page");
				expect(page.errors()).toEqual([]);
			});
		});
	});

	describe("blank text", () => {
		it("is left off outside a text element, without a warning", () => {
			const page = pageOf(`<view>{a}</view>`, { a: "  " });

			page.update({ a: "   " });

			expect(page.markup()).toBe("<view></view>");
			expect(page.warnings).toEqual([]);
		});

		it("shows inside a text element, and changes there", () => {
			const page = pageOf(`<text>{a}</text>`, { a: " " });
			expect(page.markup()).toBe("<text> </text>");

			page.update({ a: "Bye" });

			expect(page.markup()).toBe("<text>Bye</text>");
			expect(page.warnings).toEqual([]);
		});
	});

	describe("Lynx's other text elements", () => {
		it.each(["inline-text", "x-text", "x-inline-text"])("show the text in them: %s", (tag) => {
			const page = pageOf(`<text><${tag}>{a}</${tag}></text>`, { a: "Hi" });
			page.update({ a: "Bye" });
			expect(page.markup()).toContain(">Bye<");
			expect(page.warnings).toEqual([]);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("text outside a text element", () => {
		it("is left off the page and reported", () => {
			const page = mountPage(Demo, { loose: "Hello" });

			page.update({ loose: "World" });

			expect(page.markup()).toBe("<view></view>");
			expect(page.warnings).toEqual([
				'The text "Hello" in <view> doesn\'t show: put it in a <text>.',
				'The text "World" in <view> doesn\'t show: put it in a <text>.',
			]);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("a reload", () => {
		it("shows the page again on a new tree", () => {
			const page = mountPage(Demo, { cls: "card", rows: ["a"] });

			page.reload();

			expect(page.markup()).toBe('<view class="card"><text>a</text></view>');
			expect(page.errors()).toEqual([]);
		});
	});
});
