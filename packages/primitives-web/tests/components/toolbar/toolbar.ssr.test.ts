// What Toolbar's server HTML holds: the roles, names, states and tab stops of the page's parts.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ToolbarPage from "./fixtures/toolbar-page.svelte";

describe("Toolbar server render", () => {
	it("renders the page's parts with their roles, states and one tab stop", () => {
		const { body } = render(ToolbarPage);
		expect(body).toMatch(/<div[^>]*role="toolbar"[^>]*aria-orientation="horizontal"/);
		const stops = body.match(/tabindex="0"/g) ?? [];
		expect(stops).toHaveLength(1);
		expect(body).toMatch(/<button[^>]*aria-disabled="true"[^>]*>\s*(?:<!---->)?\s*Redo/);
		expect(body.match(/role="separator"[^>]*aria-orientation="vertical"/g)).toHaveLength(2);
	});
});
