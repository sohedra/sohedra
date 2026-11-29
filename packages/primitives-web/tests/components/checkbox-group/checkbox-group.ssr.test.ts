// What CheckboxGroup's server HTML leaves out: the props that only feed the group's state.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import CheckboxGroupPage from "./fixtures/checkbox-group-page.svelte";

describe("CheckboxGroup server render", () => {
	it("emits no attributes for model props", () => {
		const { body } = render(CheckboxGroupPage, { props: { value: ["apple"] } });
		expect(body).not.toMatch(/defaultvalue|default-value|allvalues|onvaluechange/i);
	});
});
