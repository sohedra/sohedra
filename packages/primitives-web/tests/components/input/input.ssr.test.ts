// What Input's server HTML holds: an `<input>` with its value, linked to a Field's label; and the
// props it leaves out.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import InputPage from "./fixtures/input-page.svelte";

describe("Input server render", () => {
	it("renders inputs with their values, the one in a Field linked to its label", () => {
		const { body } = render(InputPage);
		const id = /<label[^>]*\bfor="([^"]+)"/.exec(body)?.[1];
		expect(body).toMatch(new RegExp(`<input[^>]*\\bid="${id}"[^>]*\\bvalue="Ankara"`));
		expect(body).toMatch(/<input[^>]*\baria-label="Search"/);
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(InputPage);
		expect(body).not.toMatch(/defaultvalue|default-value|onvaluechange/i);
	});
});
