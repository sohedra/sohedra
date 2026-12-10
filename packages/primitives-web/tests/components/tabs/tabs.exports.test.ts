// What the package entry and the tabs entry export for Tabs, and its data attributes and CSS
// variables.

import { describe, expect, it } from "vitest";

import { Tabs, TabsPanelDataAttributes } from "#lib/components/tabs/index.js";
import { Tabs as RootTabs, TabsIndicatorCssVariables, TabsTabDataAttributes } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Tabs parts from the library and the tabs entry", () => {
		expect(RootTabs.Root).toBe(Tabs.Root);
		expect(Object.keys(Tabs).sort()).toEqual(["Indicator", "List", "Panel", "Root", "Tab"]);
	});

	it("exports the Tabs data attributes and CSS variables", () => {
		expect(TabsTabDataAttributes.active).toBe("data-active");
		expect(TabsPanelDataAttributes.index).toBe("data-index");
		expect(TabsIndicatorCssVariables.activeTabWidth).toBe("--active-tab-width");
	});
});
