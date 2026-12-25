// scrollIntoViewIfNeeded: the scroll position that shows a roving tab stop's item, per axis along
// its orientation: which edge aligns in left-to-right and right-to-left text, with the item's scroll
// margin and the container's scroll padding, and an axis that doesn't overflow left alone.
import { afterEach, describe, expect, it, vi } from "vitest";

import { scrollIntoViewIfNeeded } from "#lib/foundation/composite/composite-scroll.js";

/** What a case sets on the container and the item, over the defaults `setup` gives them. */
interface Fixture {
	readonly container?: Record<string, number>;
	readonly containerStyle?: Partial<CSSStyleDeclaration>;
	readonly item?: Record<string, number>;
	readonly itemStyle?: Partial<CSSStyleDeclaration>;
	/** The item is positioned against the page: the container has no `position`. */
	readonly staticContainer?: boolean;
}

interface Case extends Fixture {
	readonly name: string;
	readonly rtl?: boolean;
	readonly orientation?: "horizontal" | "vertical" | "both";
	readonly expected: { readonly left: number; readonly top: number };
}

let container: HTMLElement;

/** Sets `values` as read-only properties of `target`, over what layout would give. */
function define(target: HTMLElement, values: Record<string, unknown>): void {
	Object.defineProperties(
		target,
		Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }])),
	);
}

/**
 * A 100×100 container scrolled to (100, 100) of 300×300, so it shows 100 to 200 on both axes, and
 * a 20×20 item at (140, 140), fully visible unless a case moves or resizes it. Both are in the
 * document, so their styles resolve.
 */
function setup(options: Fixture) {
	container = document.createElement("div");
	const item = document.createElement("div");
	const scrollTo = vi.fn();
	Object.assign(container.style, options.containerStyle);
	Object.assign(item.style, options.itemStyle);
	container.append(item);
	document.body.append(container);
	define(container, {
		clientWidth: 100,
		clientHeight: 100,
		scrollWidth: 300,
		scrollHeight: 300,
		scrollLeft: 100,
		scrollTop: 100,
		...options.container,
		scrollTo,
	});
	define(item, {
		offsetLeft: 140,
		offsetTop: 140,
		offsetWidth: 20,
		offsetHeight: 20,
		...options.item,
		offsetParent: options.staticContainer ? document.body : container,
		scrollTo: vi.fn(),
	});
	return { item, scrollTo };
}

describe("scrollIntoViewIfNeeded", () => {
	afterEach(() => {
		container.remove();
	});

	it.each<Case>([
		{
			name: "keeps the scroll position while the item is visible",
			expected: { left: 100, top: 100 },
		},
		{
			name: "aligns the right edges, with the right scroll margin and padding",
			item: { offsetLeft: 190 },
			itemStyle: { scrollMarginRight: "5px" },
			containerStyle: { scrollPaddingRight: "10px" },
			orientation: "horizontal",
			expected: { left: 125, top: 100 },
		},
		{
			name: "aligns the left edges, with the left scroll margin and padding",
			item: { offsetLeft: 90 },
			itemStyle: { scrollMarginLeft: "5px" },
			containerStyle: { scrollPaddingLeft: "10px" },
			orientation: "horizontal",
			expected: { left: 75, top: 100 },
		},
		{
			name: "aligns the left edges in right-to-left text when only the left scroll margin overflows",
			item: { offsetLeft: 105 },
			itemStyle: { scrollMarginLeft: "20px" },
			rtl: true,
			orientation: "horizontal",
			expected: { left: 85, top: 100 },
		},
		{
			name: "aligns the right edges in right-to-left text when only the right edge overflows",
			item: { offsetLeft: 190 },
			rtl: true,
			orientation: "horizontal",
			expected: { left: 110, top: 100 },
		},
		{
			name: "aligns the right edges of an item wider than the container in left-to-right text",
			item: { offsetLeft: 90, offsetWidth: 150 },
			orientation: "horizontal",
			expected: { left: 140, top: 100 },
		},
		{
			name: "aligns the left edges of an item wider than the container in right-to-left text",
			item: { offsetLeft: 90, offsetWidth: 150 },
			rtl: true,
			orientation: "horizontal",
			expected: { left: 90, top: 100 },
		},
		{
			name: "aligns the top edges, with the top scroll margin and padding",
			item: { offsetTop: 90 },
			itemStyle: { scrollMarginTop: "5px" },
			containerStyle: { scrollPaddingTop: "10px" },
			orientation: "vertical",
			expected: { left: 100, top: 75 },
		},
		{
			name: "aligns the bottom edges, with the bottom scroll margin and padding",
			item: { offsetTop: 190 },
			itemStyle: { scrollMarginBottom: "5px" },
			containerStyle: { scrollPaddingBottom: "10px" },
			orientation: "vertical",
			expected: { left: 100, top: 125 },
		},
		{
			name: "aligns the top edges of an item taller than the container",
			item: { offsetTop: 90, offsetHeight: 150 },
			orientation: "vertical",
			expected: { left: 100, top: 90 },
		},
		{
			name: "scrolls both axes when the orientation is both",
			item: { offsetLeft: 190, offsetTop: 190 },
			expected: { left: 110, top: 110 },
		},
		{
			name: "doesn't scroll horizontally when the orientation is vertical",
			item: { offsetLeft: 190, offsetTop: 190 },
			orientation: "vertical",
			expected: { left: 100, top: 110 },
		},
		{
			name: "doesn't scroll vertically when the orientation is horizontal",
			item: { offsetLeft: 190, offsetTop: 190 },
			orientation: "horizontal",
			expected: { left: 110, top: 100 },
		},
		{
			name: "measures the item from a container that isn't its offset parent",
			staticContainer: true,
			container: { offsetLeft: 400, offsetTop: 400 },
			item: { offsetLeft: 404, offsetTop: 404 },
			expected: { left: 4, top: 4 },
		},
		{
			name: "leaves out where a positioned container sits on the page",
			container: { offsetLeft: 400, offsetTop: 400 },
			item: { offsetLeft: 4, offsetTop: 4 },
			expected: { left: 4, top: 4 },
		},
		{
			name: "doesn't scroll an axis that doesn't overflow",
			container: { scrollWidth: 100, scrollHeight: 100 },
			item: { offsetLeft: 190, offsetTop: 190 },
			expected: { left: 100, top: 100 },
		},
	])("$name", ({ rtl = false, orientation = "both", expected, ...options }) => {
		const { item, scrollTo } = setup(options);

		scrollIntoViewIfNeeded(container, item, rtl, orientation);

		expect(scrollTo).toHaveBeenCalledWith({ ...expected, behavior: "auto" });
	});
});
