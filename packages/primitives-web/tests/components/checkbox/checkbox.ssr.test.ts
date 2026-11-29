// What Checkbox's server HTML leaves out: the props that only feed the parts' state, and the
// properties only the DOM has.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import CheckboxPage from "./fixtures/checkbox-page.svelte";

describe("Checkbox server render", () => {
	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(CheckboxPage, { props: { indeterminate: true } });
		expect(body).not.toMatch(
			/defaultchecked|default-checked|uncheckedvalue|nativebutton|inputref|\sindeterminate=/i,
		);
	});
});
