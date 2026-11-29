// What Meter's server HTML holds: the meter's role and value attributes, the formatted value, the
// indicator's width, and no label link until the browser claims it.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import MeterDemo from "./fixtures/meter-demo.svelte";
import MeterPage from "./fixtures/meter-page.svelte";

/** The page's server HTML without Svelte's hydration markers. */
function serverHtml(props: { value?: number } = {}) {
	return render(MeterPage, { props }).body.replace(/<!--.*?-->/g, "");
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

	it("renders the label with its id, and the meter without aria-labelledby", () => {
		const body = serverHtml();
		expect(body).toMatch(/<span[^>]*id="[^"]+"[^>]*role="presentation"[^>]*>Storage used<\/span>/);
		expect(body).not.toMatch(/aria-labelledby/);
	});

	it("renders Meter.Value's children snippet in place of the formatted value", () => {
		const { body } = render(MeterDemo, {
			props: {
				value: 30,
				onValueChildren: (_formatted: string, value: number) => `${value} of 100`,
			},
		});
		expect(body.replace(/<!--.*?-->/g, "")).toMatch(
			/<span[^>]*aria-hidden="true"[^>]*>\s*30 of 100\s*<\/span>/,
		);
	});
});
