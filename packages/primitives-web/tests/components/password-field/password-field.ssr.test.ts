// What PasswordField's server HTML holds: a password input whatever the visibility, an id the
// toggle names (the Field's in a Field), and the style that hides the browser's reveal button.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";
import PasswordFieldPage from "./fixtures/password-field-page.svelte";

/** The value of `attribute` on the first `<tag>` in `body`. */
function attributeOf(body: string, tag: string, attribute: string): string | undefined {
	return new RegExp(`<${tag}[^>]*\\s${attribute}="([^"]*)"`).exec(body)?.[1];
}

describe("PasswordField server render", () => {
	it("renders a generated input id that the toggle names", () => {
		const { body } = render(PasswordFieldDemo);
		const id = attributeOf(body, "input", "id");
		expect(id).toBeTruthy();
		expect(attributeOf(body, "button", "aria-controls")).toBe(id);
	});

	it("renders a password input with its autofill hint while revealed", () => {
		const { body } = render(PasswordFieldDemo, { props: { defaultRevealed: true } });
		expect(attributeOf(body, "input", "type")).toBe("password");
		expect(attributeOf(body, "input", "autocomplete")).toBe("current-password");
	});

	it("renders the Field's id on the input, the label and the toggle", () => {
		const { body } = render(PasswordFieldPage);
		const id = attributeOf(body, "input", "id");
		expect(id).toBeTruthy();
		expect(attributeOf(body, "label", "for")).toBe(id);
		expect(attributeOf(body, "button", "aria-controls")).toBe(id);
	});

	it("renders the style that hides the browser's own reveal button in the head", () => {
		const { head, body } = render(PasswordFieldDemo);
		expect(head).toContain(".sohedra-hide-native-reveal::-ms-reveal{display:none}");
		expect(attributeOf(body, "input", "class")).toContain("sohedra-hide-native-reveal");
	});

	it("emits no attributes for model props", () => {
		const { body } = render(PasswordFieldDemo, { props: { defaultRevealed: true } });
		expect(body).not.toMatch(/defaultrevealed|default-revealed|onrevealedchange|\srevealed=/i);
	});
});
