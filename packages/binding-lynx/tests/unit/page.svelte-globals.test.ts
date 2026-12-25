import { describe, expect, it, rs } from "@rstest/core";

import type { TreeNode } from "../../src/background/elements/tree-node.ts";
import { EventTarget, structuredClone } from "../../src/background/svelte-globals.ts";
import { mountOnBackground } from "../helpers/background.ts";

/** Takes the global `name` away, which Node has and Lynx lacks. */
function without(name: string): void {
	const nothing: unknown = undefined;
	rs.stubGlobal(name, nothing);
}

/** An element as `bind:this` gives it. */
function elementOnPage(): TreeNode {
	const { root } = mountOnBackground({ "Page.svelte": "<view></view>" });
	let node = root.firstChild;
	while (node !== null && node.kind !== "element") {
		node = node.nextSibling;
	}
	if (node === null) throw new Error("No element.");
	return node;
}

class Point {
	x = 1;
}

describe("Svelte's structuredClone, on a thread without one", () => {
	it.each([
		["a date", new Date(5)],
		["a regular expression", /a/g],
		["bytes", new Uint8Array([1, 2])],
		["fractions", new Float32Array([0.5, 1.5])],
		["a map in a class instance", Object.assign(new Point(), { sizes: new Map([["a", 1]]) })],
	])("copies %s as the standard's does", (_, value) => {
		const standard = globalThis.structuredClone(value);
		without("structuredClone");
		const copy = structuredClone(value);
		expect(copy).not.toBe(value);
		expect(copy).toEqual(standard);
	});

	it.each([1, "a", true, null, undefined, 2n])("gives %s back", (value) => {
		without("structuredClone");
		expect(structuredClone(value)).toBe(value);
	});

	it.each([
		["a function", () => 1],
		["a symbol", Symbol("s")],
	])("refuses %s", (_, value) => {
		without("structuredClone");
		expect(() => structuredClone(value)).toThrow("unable to serialize");
	});

	it("refuses what has an element of the page, whose tree it would copy", () => {
		const holder = Object.assign(new Point(), { el: elementOnPage() });
		without("structuredClone");
		expect(() => structuredClone(holder)).toThrow("unable to serialize");
	});
});

describe("A polyfill that comes after Svelte", () => {
	it("copies in place of ours", () => {
		rs.stubGlobal("structuredClone", () => "the polyfill's");
		expect(structuredClone({})).toBe("the polyfill's");
	});

	it("says what is an EventTarget, beside the page's elements", () => {
		class Polyfill {}
		without("EventTarget");
		expect(new Polyfill() instanceof EventTarget).toBe(false);
		rs.stubGlobal("EventTarget", Polyfill);
		expect(new Polyfill() instanceof EventTarget).toBe(true);
		expect(elementOnPage() instanceof EventTarget).toBe(true);
	});
});
