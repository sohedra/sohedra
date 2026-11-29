// What Fieldset's server HTML holds: a native fieldset, disabled when the root is, named by its
// legend's id.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import FieldsetPage from "./fixtures/fieldset-page.svelte";

describe("Fieldset server render", () => {
	it("renders native fieldsets named by their legends' ids", () => {
		const { body } = render(FieldsetPage);
		expect(body.match(/<fieldset/g)).toHaveLength(2);
		const legendIds = [
			...body.matchAll(/<div[^>]*\bid="([^"]+)"[^>]*>(?:<!---->)*(?:Billing|Shipping)/g),
		].map((match) => match[1]);
		expect(legendIds).toHaveLength(2);
		const labelledBy = [...body.matchAll(/<fieldset[^>]*aria-labelledby="([^"]+)"/g)].map(
			(match) => match[1],
		);
		expect(labelledBy).toEqual(legendIds);
	});

	it("disables every fieldset and its fields when the root is disabled", () => {
		const { body } = render(FieldsetPage, { props: { disabled: true } });
		expect(body.match(/<fieldset[^>]*\bdisabled=""/g)).toHaveLength(2);
		expect(body.match(/<input[^>]*\bdisabled=""/g)).toHaveLength(2);
	});
});
