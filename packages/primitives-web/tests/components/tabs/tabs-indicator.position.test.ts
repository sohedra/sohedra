// Tabs.Indicator's CSS variables: the active tab's position and size, in pixels, as the indicator
// sets them (the core store only reports the position and size).

import { describe, expect, it } from "vitest";

import { tabsIndicatorCssVariables } from "#lib/components/tabs/tabs-attributes.js";

describe("Tabs.Indicator", () => {
	describe("CSS variables", () => {
		it("names the position and the size in pixels", () => {
			expect(
				tabsIndicatorCssVariables(
					{ left: 10, right: 140, top: 2, bottom: 2 },
					{ width: 50, height: 20 },
				),
			).toEqual({
				"--active-tab-left": "10px",
				"--active-tab-right": "140px",
				"--active-tab-top": "2px",
				"--active-tab-bottom": "2px",
				"--active-tab-width": "50px",
				"--active-tab-height": "20px",
			});
		});

		it("is null without a position or a size", () => {
			expect(tabsIndicatorCssVariables(null, { width: 1, height: 1 })).toBe(null);
			expect(tabsIndicatorCssVariables({ left: 0, right: 0, top: 0, bottom: 0 }, null)).toBe(null);
		});
	});
});
