// The tab stop RadioGroup's server HTML renders: before hydration, one radio must be reachable
// with Tab, the checked one if any, else the first enabled one, and none in a disabled group.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import RadioGroupDemo, { type RadioSpec } from "./fixtures/radio-group-demo.svelte";

function radio(value: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": value, ...props } };
}

/** The `tabindex` of each radio in the server HTML, by test id. */
function tabIndices(body: string): Record<string, string | undefined> {
	return Object.fromEntries(
		Array.from(body.matchAll(/<span\b([^>]*role="radio"[^>]*)>/g), ([, attributes]) => [
			/data-testid="([^"]*)"/.exec(attributes!)?.[1],
			/tabindex="([^"]*)"/.exec(attributes!)?.[1],
		]),
	);
}

describe("RadioGroup server render", () => {
	it("puts the tab stop on the first radio", () => {
		const { body } = render(RadioGroupDemo, {
			props: { radios: [radio("male"), radio("female")] },
		});

		expect(tabIndices(body)).toEqual({ male: "0", female: "-1" });
	});

	it("puts the tab stop on the first enabled radio", () => {
		const { body } = render(RadioGroupDemo, {
			props: { radios: [radio("male", { disabled: true }), radio("female")] },
		});

		expect(tabIndices(body)).toEqual({ male: "-1", female: "0" });
	});

	it("puts the tab stop on the checked radio", () => {
		const { body } = render(RadioGroupDemo, {
			props: { group: { defaultValue: "female" }, radios: [radio("male"), radio("female")] },
		});

		expect(tabIndices(body)).toEqual({ male: "-1", female: "0" });
	});

	it("keeps a disabled group out of the tab order", () => {
		const { body } = render(RadioGroupDemo, {
			props: { group: { disabled: true }, radios: [radio("male"), radio("female")] },
		});

		expect(tabIndices(body)).toEqual({ male: "-1", female: "-1" });
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(RadioGroupDemo, {
			props: { group: { defaultValue: "female" }, radios: [radio("male"), radio("female")] },
		});
		expect(body).not.toMatch(/defaultvalue|default-value|inputref|onvaluechange/i);
	});
});
