import { describe, expect, it } from "@rstest/core";

import type { EngineElement } from "../../src/main-thread/lynx/element-functions.ts";
import { TestEngine } from "../helpers/engine.ts";

/** The page `#top > view.a.b[data-x=1] > (text.c, view.a > text.c)`, then `image#pic`, by ids. */
function page() {
	const engine = new TestEngine();
	const add = (parent: EngineElement, id: string, element: EngineElement, classes = "") => {
		engine.__SetID(element, id);
		engine.__SetClasses(element, classes);
		engine.__AppendElement(parent, element);
		return element;
	};
	const top = add(engine.page, "top", engine.__CreateView(0));
	const outer = add(top, "outer", engine.__CreateView(0), "a b");
	engine.__AddDataset(outer, "x", "1");
	engine.__AddDataset(outer, "count", 1);
	add(outer, "first", engine.__CreateText(0), "c");
	const inner = add(outer, "inner", engine.__CreateView(0), "a");
	add(inner, "second", engine.__CreateText(0), "c");
	engine.__SetAttribute(add(top, "pic", engine.__CreateImage(0)), "mode", "aspectFit");
	const ids = (found: readonly EngineElement[]) => found.map((each) => engine.inspect(each).id);
	return {
		one(selector: string) {
			const found = engine.__QuerySelector(top, selector);
			return found === null ? null : engine.inspect(found).id;
		},
		all: (selector: string) => ids(engine.__QuerySelectorAll(top, selector)),
	};
}

describe("The test engine's selectors", () => {
	it.each([
		["text", ["first", "second"]],
		["view.a", ["outer", "inner"]],
		[".a.b", ["outer"]],
		["#outer .c", ["first", "second"]],
		["#outer > .c", ["first"]],
		[".a .a>text", ["second"]],
		["[data-x=1]", ["outer"]],
		["[data-count]", ["outer"]],
		["image[mode^=aspect]", ["pic"]],
		["#pic, .c", ["first", "second", "pic"]],
		[".missing", []],
	])("finds all of %s, in the page's order", (selector, ids) => {
		expect(page().all(selector)).toEqual(ids);
	});

	// As a phone does: Lynx compares a value that isn't text as an empty one.
	it("finds nothing by the value of a number", () => {
		expect(page().all("[data-count=1]")).toEqual([]);
	});

	it("finds the element it starts from too, as Lynx does", () => {
		expect(page().all("view")).toEqual(["top", "outer", "inner"]);
		expect(page().one("view")).toBe("top");
	});

	it("takes the first selector of a list that finds one", () => {
		expect(page().one(".missing, #pic, .c")).toBe("pic");
		expect(page().one(".missing")).toBeNull();
	});

	it.each(["*", ".a:hover", ".a + .b", "> .a", ".a >", '[data-x="1"]', "."])(
		"refuses %s, which finds nothing in Lynx",
		(selector) => {
			expect(() => page().all(selector)).toThrow("Lynx can't read the selector");
		},
	);
});
