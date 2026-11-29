// What ToggleGroup's server HTML holds: the roles, names, states and tab stops of the page's parts.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ToggleGroupPage from "./fixtures/toggle-group-page.svelte";

describe("ToggleGroup server render", () => {
	it("renders the page's parts with their roles, states and one tab stop", () => {
		const { body } = render(ToggleGroupPage, { props: { value: ["center"] } });
		expect(body).toMatch(/<div[^>]*data-orientation="horizontal"[^>]*role="group"/);
		const toggles = body.match(/<button[^>]*>/g) ?? [];
		expect(toggles.map((toggle) => /tabindex="(-?\d)"/.exec(toggle)?.[1])).toEqual([
			"0",
			"-1",
			"-1",
		]);
		expect(toggles[1]).toMatch(/aria-pressed="true"/);
		expect(toggles[2]).toMatch(/disabled=""/);
	});
});
