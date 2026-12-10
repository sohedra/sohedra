// What Separator's server HTML holds: the role, `aria-orientation` and `data-orientation` of each
// separator on the page.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import SeparatorPage from "./fixtures/separator-page.svelte";

describe("Separator server render", () => {
	it("renders each separator with its role and orientation", () => {
		const { body } = render(SeparatorPage);
		const separators = body.match(/<div[^>]*role="separator"[^>]*>/g) ?? [];
		expect(separators).toHaveLength(2);
		expect(separators[0]).toMatch(/aria-orientation="horizontal"/);
		expect(separators[0]).toMatch(/data-orientation="horizontal"/);
		expect(separators[1]).toMatch(/aria-orientation="vertical"/);
		expect(separators[1]).toMatch(/data-orientation="vertical"/);
	});
});
