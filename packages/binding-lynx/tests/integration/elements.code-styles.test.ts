// Styles set from code: they win over `style` for their properties, as a `style:` directive does,
// through Svelte's writes, until code gives them back.

import { describe, expect, it } from "@rstest/core";

import type { LynxElement } from "../helpers/compile.ts";
import type { TestElement } from "../helpers/engine.ts";
import { mountPage } from "../helpers/page.ts";
import type { TestPage } from "../helpers/page.ts";
import CodeStyles from "./fixtures/elements-code-styles.svelte";

interface Styled {
	readonly page: TestPage<{ style?: string }>;
	readonly node: LynxElement;
	/** The box on the engine. */
	box(): TestElement;
}

function styled(style: string): Styled {
	let kept: LynxElement | undefined;
	const page = mountPage(CodeStyles, {
		style,
		keep: (node: LynxElement) => {
			kept = node;
		},
	});
	if (kept === undefined) throw new Error("The box wasn't attached.");
	const box = (): TestElement => {
		const found = page.engine.find((element) => element.classes === "box");
		if (found === undefined) throw new Error("The box isn't on the page.");
		return found;
	};
	return { page, node: kept, box };
}

/** The box's markup without its text. */
function boxMarkup(page: TestPage<Record<string, unknown>>): string {
	return page.markup().replace("<text>box</text>", "");
}

describe("A style set from code", () => {
	it("goes on top of the element's style, without writing the style again", () => {
		const { page, node } = styled("color: red;");
		const written = page.engine.calls("__SetInlineStyles");

		node.setStyleProperty("opacity", 0.5);
		page.update({});

		expect(boxMarkup(page)).toBe('<view class="box" style="color: red; opacity: 0.5;"></view>');
		expect(page.engine.calls("__SetInlineStyles")).toBe(written);
	});

	it("goes with an element whose first patch hasn't left yet", () => {
		const page = mountPage(CodeStyles, {
			style: "color: red;",
			keep: (node: LynxElement) => {
				node.setStyleProperty("opacity", 0.5);
				node.setStyleProperty("width", null);
			},
		});

		expect(boxMarkup(page)).toBe('<view class="box" style="color: red; opacity: 0.5;"></view>');
	});

	it("wins over the style for its property, through Svelte's writes", () => {
		const { page, node } = styled("color: red;");

		node.setStyleProperty("color", "blue");
		page.update({ style: "color: green; width: 10px;" });

		expect(boxMarkup(page)).toBe(
			'<view class="box" style="color: green; width: 10px; color: blue;"></view>',
		);
	});

	it("gives the property back to the style when set to null or empty", () => {
		const { page, node } = styled("color: red;");
		node.setStyleProperties({ color: "blue", opacity: 0.5 });
		page.update({});

		node.setStyleProperty("color", null);
		page.update({ style: "color: green;" });
		expect(boxMarkup(page)).toBe('<view class="box" style="color: green; opacity: 0.5;"></view>');

		node.setStyleProperty("opacity", "");
		page.update({});
		expect(boxMarkup(page)).toBe('<view class="box" style="color: green;"></view>');
	});

	it("sets a custom property, which the element's children read", () => {
		const { page, node, box } = styled("color: red;");

		node.setStyleProperties({ "--tone": "red", opacity: 1 });
		page.update({});

		expect(box().customProperties).toEqual({ "--tone": "red" });
		expect(boxMarkup(page)).toBe(
			'<view class="box" style="color: red; --tone: red; opacity: 1;"></view>',
		);
	});
});

describe("An element's style", () => {
	it("clears the custom properties it held when it becomes empty", () => {
		const { page, box } = styled("--tone: green;");
		expect(box().customProperties).toEqual({ "--tone": "green" });

		page.update({ style: "" });

		expect(box().customProperties).toEqual({});
	});
});
