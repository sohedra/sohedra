// What Field's server HTML holds: each label's link to its control, the default value, an error
// shown from the start, each control named by its label and described by its description and by
// the error its form gives it; and the props it leaves out.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import FieldInForm from "./fixtures/field-in-form.svelte";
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

	it("names the switch by its label", () => {
		const { body } = render(FieldPage);
		const labelId = /<label id="([^"]+)"[^>]*>(?:<!---->)*News/.exec(body)?.[1];
		expect(labelId).toBeDefined();
		expect(body).toMatch(new RegExp(`role="switch"[^>]*aria-labelledby="${labelId}"`));
	});

	it("names the control by its label and describes it by its description", () => {
		const { body } = render(FieldPage);
		const labelId = /<label id="([^"]+)"[^>]*>(?:<!---->)*Email/.exec(body)?.[1];
		const descriptionId = /<p id="([^"]+)"[^>]*>(?:<!---->)*We never share it/.exec(body)?.[1];
		expect(labelId).toBeDefined();
		expect(descriptionId).toBeDefined();
		const input = /<input[^>]*type="email"[^>]*>/.exec(body)?.[0];
		expect(input).toContain(`aria-labelledby="${labelId}"`);
		expect(input).toMatch(new RegExp(`aria-describedby="[^"]*\\b${descriptionId}\\b`));
	});

	it("describes the control by the error its form gives the field", () => {
		const { body } = render(FieldInForm, {
			props: { form: { errors: { email: "Taken" } }, root: { name: "email" }, errors: [{}] },
		});
		const errorId = /<div[^>]*\bid="([^"]+)" data-testid="error"/.exec(body)?.[1];
		expect(errorId).toBeDefined();
		const input = /<input[^>]*>/.exec(body)?.[0];
		expect(input).toMatch(new RegExp(`aria-describedby="[^"]*\\b${errorId}\\b`));
		expect(input).toContain('aria-invalid="true"');
	});

	// The control renders before the error, so only an error its Field.Root foresees (its form's or
	// its validity's) names it on the server; one given through `errors` names it once hydrated.
	it("renders an error given through errors, without a starting style", () => {
		const { body } = render(FieldInForm, {
			props: { error: { errors: [{ message: "Taken" }] } },
		});
		const error = /<div[^>]*data-testid="error"[^>]*>/.exec(body)?.[0];
		expect(error).toBeDefined();
		expect(error).not.toContain("data-starting-style");
		expect(body).toContain("Taken");
	});

	it("names no error of a valid field", () => {
		const { body } = render(FieldPage);
		expect(body).not.toMatch(/aria-describedby="[^"]*-error/);
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(FieldPage);
		expect(body).not.toMatch(
			/defaultvalue|default-value|onvaluechange|nativelabel|validationmode/i,
		);
	});
});
