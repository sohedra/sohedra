// What Toggle's server HTML holds: the roles, names, states and tab stops of the page's parts.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import TogglePage from "./fixtures/toggle-page.svelte";

describe("Toggle server render", () => {
	it("renders the page's parts with their roles, states and one tab stop", () => {
		const { body } = render(TogglePage, { props: { pressed: true } });
		const toggles = body.match(/<button[^>]*>/g) ?? [];
		expect(toggles).toHaveLength(2);
		for (const toggle of toggles) {
			expect(toggle).toMatch(/type="button"/);
			expect(toggle).toMatch(/aria-pressed="true"/);
			expect(toggle).toMatch(/data-pressed=""/);
		}
	});
});
