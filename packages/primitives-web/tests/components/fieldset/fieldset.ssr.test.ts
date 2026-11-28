// What Fieldset's server HTML holds: a native fieldset, disabled when the root is, with each
// legend's id; the legend names its fieldset only after hydration.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import FieldsetPage from "./fixtures/fieldset-page.svelte";

describe("Fieldset server render", () => {
	it("renders native fieldsets and legends with ids, but no aria-labelledby yet", () => {
		const { body } = render(FieldsetPage);
		expect(body.match(/<fieldset/g)).toHaveLength(2);
		expect(body.match(/<div[^>]*\bid="[^"]+"[^>]*>(?:<!---->)*(?:Billing|Shipping)/g)).toHaveLength(
			2,
		);
		expect(body).not.toContain("aria-labelledby");
	});

	it("disables every fieldset and its fields when the root is disabled", () => {
		const { body } = render(FieldsetPage, { props: { disabled: true } });
		expect(body.match(/<fieldset[^>]*\bdisabled=""/g)).toHaveLength(2);
		expect(body.match(/<input[^>]*\bdisabled=""/g)).toHaveLength(2);
	});
});
