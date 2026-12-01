// What Tabs' server HTML holds: the page's roles, ids and tab stops, and the indicator's
// pre-hydration script (inlined after the indicator, with the CSP nonce).

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { TABS_INDICATOR_PREHYDRATION_SCRIPT } from "#lib/components/tabs/tabs-indicator-script.js";

import TabsPage from "./fixtures/tabs-page.svelte";
import TabsPrehydration from "./fixtures/tabs-prehydration.svelte";

describe("Tabs server render", () => {
	it("renders the tab list, the selected tab and its panel with ids, and their tab stops", () => {
		const { body } = render(TabsPage);
		expect(body).toMatch(/<div[^>]*role="tablist"[^>]*aria-label="Project"/);
		expect(body.match(/role="tab"/g)).toHaveLength(3);
		// One stop in the list (the selected tab) and the panel; the links come once mounted.
		expect(body.match(/tabindex="0"/g) ?? []).toHaveLength(2);
		const selectedTab = /<button[^>]*aria-selected="true"[^>]*>/.exec(body)?.[0] ?? "";
		expect(selectedTab).toMatch(/ id="[^"]+"/);
		expect(selectedTab).toContain('tabindex="0"');
		const panel = /<div[^>]*role="tabpanel"[^>]*>/.exec(body)?.[0] ?? "";
		expect(panel).toMatch(/ id="[^"]+"/);
		expect(panel).toContain('tabindex="0"');
	});
});

describe("<Tabs.Indicator /> pre-hydration rendering", () => {
	it("renders the inline pre-hydration script during server-side rendering", () => {
		const { body } = render(TabsPrehydration, { props: {} });

		expect(body).toContain("<script>");
	});

	it("inlines the script contents during server-side rendering", () => {
		const { body } = render(TabsPrehydration, { props: {} });

		expect(body).toContain(`<script>${TABS_INDICATOR_PREHYDRATION_SCRIPT}</script>`);
		// The script finds the indicator as its previous element sibling: only comments between.
		const indicatorEnd = body.indexOf("</span>", body.indexOf('role="presentation"'));
		expect(body.slice(indicatorEnd, body.indexOf("<script>"))).toMatch(/^<\/span>(<!--[^>]*-->)*$/);
	});

	it("applies the CSP nonce to the pre-hydration script", () => {
		const { body } = render(TabsPrehydration, { props: { nonce: "test-nonce" } });

		expect(body).toContain('<script nonce="test-nonce">');
	});
});
