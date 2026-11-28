// What Form's server HTML holds: a `<form novalidate>`, a server error shown on its field and
// marked on its control; and the props it leaves out.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import FormPage from "./fixtures/form-page.svelte";

describe("Form server render", () => {
	it("renders a form without native validation, with the server error on its field", () => {
		const { body } = render(FormPage);
		expect(body).toMatch(/<form[^>]*\bnovalidate=""/);
		expect(body).toContain("Email is already taken.");
		expect(body).toMatch(/<input[^>]*\baria-invalid="true"[^>]*>/);
		expect(body.match(/aria-invalid/g)).toHaveLength(1);
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(FormPage);
		expect(body).not.toMatch(/onformsubmit|validationmode|defaultvalue/i);
	});
});
