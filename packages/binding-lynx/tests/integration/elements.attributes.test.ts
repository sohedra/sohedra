// Attribute values as the engine keeps them, and the element function each kind of attribute goes
// through.

import { describe, expect, it } from "@rstest/core";

import { compiled } from "../helpers/compile.ts";
import type { TestElement } from "../helpers/engine.ts";
import { mountPage } from "../helpers/page.ts";
import type { TestPage } from "../helpers/page.ts";
import Attributes from "./fixtures/elements-attributes.svelte";
import UnchangedStyles from "./fixtures/elements-unchanged-styles.svelte";
import Unsendable from "./fixtures/elements-unsendable.svelte";

function byClass(page: TestPage<Record<string, unknown>>, name: string): TestElement {
	const found = page.engine.find((element) => element.classes.split(" ").includes(name));
	if (found === undefined) throw new Error(`No element has the class ${name}.`);
	return found;
}

/** A page of `markup`, on the background only. */
function pageOf(
	markup: string,
	props: Record<string, unknown> = {},
): TestPage<Record<string, unknown>> {
	const files = { "Page.svelte": `<script>let { a, b } = $props();</script>\n\n${markup}` };
	return mountPage<Record<string, unknown>>(compiled(files, "client"), props);
}

/** An object that holds itself, which JSON can't write. */
function cyclic(): object {
	const value: Record<string, unknown> = {};
	value["self"] = value;
	return value;
}

describe("Elements", () => {
	describe("attribute values", () => {
		it("keeps objects and arrays as values, and data-* in the dataset", () => {
			const page = mountPage(Attributes, {});

			const object = byClass(page, "object");
			expect(object.attributes.get("accessibility-actions")).toEqual([
				{ name: "activate", label: "Go" },
			]);
			expect(object.dataset).toEqual({ config: { a: 1 } });
			expect(object.attributes.has("data-config")).toBe(false);
			expect(byClass(page, "array").attributes.get("item-snap")).toEqual(["x", "y"]);
		});

		it("keeps typed values and empty strings as they are", () => {
			const page = mountPage(Attributes, {});

			const explicit = byClass(page, "explicit");
			expect(explicit.attributes.get("muted")).toBe(true);
			expect(explicit.attributes.get("loop")).toBe(false);
			expect(byClass(page, "blank").attributes.get("placeholder")).toBe("");
		});

		it("applies a spread with its typed values, and leaves out what is null", () => {
			const page = mountPage(Attributes, {});

			const spread = Object.fromEntries(byClass(page, "spread").attributes);
			expect(spread).toEqual({
				muted: true,
				loop: false,
				"sticky-top": true,
				"span-count": 2,
				animation: { name: "fade" },
				title: "plain",
			});
		});

		it("joins style directives into the inline styles", () => {
			const page = mountPage(Attributes, {});

			expect(byClass(page, "styled").styles).toBe("padding: 2px; color: red;");
		});

		it("gives a number id to the engine as text", () => {
			const page = mountPage(Attributes, {});

			expect(byClass(page, "picture").id).toBe("5");
		});
	});

	describe("an attribute set to null", () => {
		it("is removed, and set again when it has a value", () => {
			const page = mountPage(Attributes, { shown: true, kind: "card" });

			page.update({ shown: false, kind: null });
			expect(byClass(page, "toggle").attributes.has("title")).toBe(false);
			expect(byClass(page, "data").dataset).toEqual({ index: 3 });

			page.update({ shown: true, kind: "row" });
			expect(byClass(page, "toggle").attributes.get("title")).toBe("on");
			expect(byClass(page, "data").dataset).toEqual({ index: 3, kind: "row" });
			expect(page.errors()).toEqual([]);
		});
	});

	describe("a class, an id, a style and data", () => {
		it("are gone when they are set to null, and the rest stays", () => {
			const page = pageOf(
				`<view class={a} id={a} style={a && "color: red"} data-kind="card" data-n={a}></view>`,
				{ a: "x" },
			);
			expect(page.markup()).toBe(
				'<view class="x" id="x" style="color: red" data-kind="card" data-n="x"></view>',
			);

			page.update({ a: null });

			expect(page.markup()).toBe('<view data-kind="card"></view>');
		});
	});

	describe("nothing is sent", () => {
		it("for a function, on an element on the page or one that comes later", () => {
			const page = pageOf(`<view title={b}></view>{#if a}<view title={b}></view>{/if}`, {
				b: () => {},
			});

			page.update({ a: true });
			page.update({ b: () => {} });

			expect(page.markup()).toBe("<view></view><view></view>");
			expect(page.engine.calls("__SetAttribute")).toBe(0);
		});

		it("for an attribute that never had a value", () => {
			const page = pageOf(`<view title={a}></view>`, { a: undefined });

			page.update({ a: null });

			expect(page.engine.calls("__SetAttribute")).toBe(0);
		});

		it("for a spread's value that is the same", () => {
			const page = pageOf(`<view {...a}></view>`, { a: { class: "x", hidden: false } });

			page.update({ a: { class: "x", hidden: false } });

			expect(page.engine.calls("__SetClasses")).toBe(1);
			expect(page.engine.calls("__SetAttribute")).toBe(1);
		});
	});

	describe("a class and a style", () => {
		it("are not set again when a change beside them leaves them as they were", () => {
			const page = mountPage(UnchangedStyles, { count: 0 });
			const classes = page.engine.calls("__SetClasses");
			const styles = page.engine.calls("__SetInlineStyles");

			page.update({ count: 1 });
			expect(page.markup()).toBe(
				'<view class="counter calm" style="color: red;"><text>1</text></view>',
			);
			expect(page.engine.calls("__SetClasses")).toBe(classes);
			expect(page.engine.calls("__SetInlineStyles")).toBe(styles);

			page.update({ tone: "loud", color: "blue" });
			expect(page.engine.calls("__SetClasses")).toBe(classes + 1);
			expect(page.engine.calls("__SetInlineStyles")).toBe(styles + 1);
		});
	});

	describe("a value that can't cross to the main thread", () => {
		const leftOut = "Error: <view data-value>: the value can't cross to the main thread. ";

		it("is left out and reported, and the rest of its patch shows", () => {
			const page = mountPage(Unsendable, { value: 1 });

			page.update({ value: cyclic(), label: "b" });
			expect(byClass(page, "shown").dataset).toEqual({ value: 1 });
			expect(page.markup()).toContain("<text>b</text>");
			expect(page.errors().map(String)).toEqual([expect.stringContaining(leftOut)]);

			page.update({ value: 2, label: "c" });
			expect(byClass(page, "shown").dataset).toEqual({ value: 2 });
			expect(page.markup()).toContain("<text>c</text>");
		});

		it("leaves an element shown for the first time without it", () => {
			const page = mountPage(Unsendable, { value: 1 });

			page.update({ value: cyclic(), extra: true });
			const extra = byClass(page, "extra");
			expect(extra.dataset).toEqual({});
			expect(extra.attributes.get("title")).toBe("extra");
			expect(page.errors().map(String)).toEqual([
				expect.stringContaining(leftOut),
				expect.stringContaining(leftOut),
			]);
		});

		it("is a BigInt too", () => {
			const page = mountPage(Unsendable, { value: 1 });

			page.update({ value: 10n });
			expect(byClass(page, "shown").dataset).toEqual({ value: 1 });
			expect(page.errors().map(String)).toEqual([expect.stringContaining(leftOut)]);
		});
	});

	describe("an object value", () => {
		it("goes as it was when set, not as it is when the patch goes", () => {
			const page = mountPage(Unsendable, {});

			expect(byClass(page, "box").dataset).toEqual({ box: { n: 1 } });
		});
	});
});
