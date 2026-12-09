// What Meter's server HTML holds: the meter's role and value attributes, the formatted value, the
// indicator's width, and the label link from the first render on.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import MeterDemo from "./fixtures/meter-demo.svelte";
import MeterPage from "./fixtures/meter-page.svelte";

/** The page's server HTML without Svelte's hydration markers. */
function serverHtml(props: { value?: number } = {}) {
	return withoutHydrationMarkers(render(MeterPage, { props }).body);
}

describe("Meter server render", () => {
	it("renders the meter with its value attributes and formatted value", () => {
		const body = serverHtml({ value: 40 });
		expect(body).toMatch(
			/<div[^>]*aria-valuemax="100"[^>]*aria-valuemin="0"[^>]*aria-valuenow="40"/,
		);
		expect(body).toMatch(/aria-valuetext="40%"/);
		expect(body).toMatch(/role="meter"/);
		expect(body).toMatch(/<span[^>]*aria-hidden="true"[^>]*>40%<\/span>/);
		expect(body).toMatch(/width: 40%/);
	});

	it("renders the label with its id, and the meter named by it", () => {
		const body = serverHtml();
		const labelId = body.match(
			/<span[^>]*id="([^"]+)"[^>]*role="presentation"[^>]*>Storage used<\/span>/,
		)?.[1];
		expect(labelId).toBeTruthy();
		expect(body).toMatch(new RegExp(`<div[^>]*aria-labelledby="${labelId}"[^>]*role="meter"`));
	});

	it("renders Meter.Value's children snippet in place of the formatted value", () => {
		const { body } = render(MeterDemo, {
			props: {
				value: 30,
				onValueChildren: (_formatted: string, value: number) => `${value} of 100`,
			},
		});
		expect(withoutHydrationMarkers(body)).toMatch(
			/<span[^>]*aria-hidden="true"[^>]*>\s*30 of 100\s*<\/span>/,
		);
	});
});
