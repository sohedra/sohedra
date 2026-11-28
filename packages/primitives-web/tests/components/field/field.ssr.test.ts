// What Field's server HTML holds: each label's link to its control, the default value, an error
// shown from the start and a switch named by its label; and the props it leaves out.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import FieldPage from "./fixtures/field-page.svelte";

describe("Field server render", () => {
	it("links each label to its control with `for` and the control's id", () => {
		const { body } = render(FieldPage);
		const fors = [...body.matchAll(/<label[^>]*\bfor="([^"]+)"/g)].map((match) => match[1]);
		expect(fors).toHaveLength(2);
		for (const id of fors) {
			expect(body).toMatch(new RegExp(`<input[^>]*\\bid="${id}"`));
		}
	});

	it("renders the default value, and the error that shows from the start", () => {
		const { body } = render(FieldPage);
		expect(body).toMatch(/<input[^>]*\bvalue="ada@example.com"/);
		expect(body).toContain("Enter a valid email.");
	});

	it("names the switch by the input its label points at", () => {
		const { body } = render(FieldPage);
		const inputId = /<input type="checkbox"[^>]*\bid="([^"]+)"/.exec(body)?.[1];
		expect(inputId).toBeDefined();
		expect(body).toMatch(new RegExp(`role="switch"[^>]*aria-labelledby="${inputId}"`));
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(FieldPage);
		expect(body).not.toMatch(
			/defaultvalue|default-value|onvaluechange|nativelabel|validationmode/i,
		);
	});
});
