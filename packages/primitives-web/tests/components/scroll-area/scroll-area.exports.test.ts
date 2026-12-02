// What the package entry and the scroll-area entry export for ScrollArea.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/scroll-area/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same ScrollArea from the library and the scroll-area entry", () => {
		expect(library.ScrollArea).toBe(entry.ScrollArea);
		expect(Object.keys(entry.ScrollArea).sort()).toEqual([
			"Content",
			"Corner",
			"Root",
			"Scrollbar",
			"Thumb",
			"Viewport",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"ScrollArea",
			"ScrollAreaContentDataAttributes",
			"ScrollAreaRootCssVariables",
			"ScrollAreaRootDataAttributes",
			"ScrollAreaScrollbarCssVariables",
			"ScrollAreaScrollbarDataAttributes",
			"ScrollAreaThumbDataAttributes",
			"ScrollAreaViewportCssVariables",
			"ScrollAreaViewportDataAttributes",
		]);
	});
});
