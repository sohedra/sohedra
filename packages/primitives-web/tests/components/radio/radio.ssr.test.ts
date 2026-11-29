// What Radio's server HTML leaves out: the props that only feed the parts' state, and the
// properties only the DOM has.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import RadioPage from "./fixtures/radio-page.svelte";

describe("Radio server render", () => {
	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(RadioPage, { props: { value: "small" } });
		expect(body).not.toMatch(/defaultvalue|default-value|nativebutton|inputref|keepmounted/i);
	});
});
