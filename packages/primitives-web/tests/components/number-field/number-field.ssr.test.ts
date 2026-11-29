// What NumberField's server HTML holds: the formatted text in the input, the number in the named
// hidden input, the label's link to the input, the keyboard it asks for; no scrub cursor; and the
// props it leaves out.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import NumberFieldPage from "./fixtures/number-field-page.svelte";

const PRICE = {
	label: "Price",
	name: "price",
	value: 1234.5,
	max: 10000,
	locale: "en-US",
	format: { style: "currency", currency: "USD" } as Intl.NumberFormatOptions,
};

describe("NumberField server render", () => {
	it("renders the formatted text in the input, linked to the field's label", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		const id = /<label[^>]*\bfor="([^"]+)"/.exec(body)?.[1];
		expect(id).toBeTruthy();
		expect(body).toMatch(new RegExp(`<input[^>]*\\bid="${id}"[^>]*\\bvalue="\\$1,234\\.50"`));
		expect(body).toMatch(/<input[^>]*\binputmode="numeric"/);
	});

	it("names the field's label in the input's aria-labelledby", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		const labelId = /<label[^>]*\bid="([^"]+)"/.exec(body)?.[1];
		expect(labelId).toBeTruthy();
		expect(body).toMatch(new RegExp(`<input[^>]*\\baria-labelledby="${labelId}"`));
	});

	it("renders the number in the hidden input, under the field's name", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		expect(body).toMatch(/<input[^>]*\btype="number"[^>]*>/);
		const hidden = /<input[^>]*\btype="number"[^>]*>/.exec(body)![0];
		expect(hidden).toMatch(/\bname="price"/);
		expect(hidden).toMatch(/\bvalue="1234\.5"/);
	});

	it("renders the steppers' names and the input they control", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		const id = /<label[^>]*\bfor="([^"]+)"/.exec(body)?.[1];
		expect(body).toMatch(new RegExp(`<button[^>]*\\baria-label="Increase"[^>]*`));
		expect(body).toMatch(new RegExp(`<button[^>]*\\baria-controls="${id}"`));
	});

	it("renders no ScrubAreaCursor, which moves into the body once mounted", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		expect(body).toMatch(/<span[^>]*\brole="presentation"/);
		expect(body.match(/\brole="presentation"/g)).toHaveLength(1);
	});

	it("emits no attributes for model props or DOM-only properties", () => {
		const { body } = render(NumberFieldPage, { props: PRICE });
		expect(body).not.toMatch(/defaultvalue|default-value|onvaluechange|allowwheelscrub|smallstep/i);
	});
});
