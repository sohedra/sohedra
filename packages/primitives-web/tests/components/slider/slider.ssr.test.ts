// What Slider's server HTML holds: the thumbs' range inputs with their values, bounds, names and
// orientation, the formatted output, the label left unlinked until hydration, and one
// pre-hydration script for edge-aligned thumbs.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import SliderDemo from "./fixtures/slider-demo.svelte";
import SliderPage from "./fixtures/slider-page.svelte";
import SliderServerLayout from "./fixtures/slider-server-layout.svelte";

/** The opening tag of the element whose attributes match `pattern`. */
function openingTag(html: string, pattern: string) {
	const tag = html.match(new RegExp(`<[a-z]+[^>]*${pattern}[^>]*>`))?.[0];
	if (tag === undefined) {
		throw new Error(`No element matches ${pattern}`);
	}
	return tag;
}

/** Every opening tag of a range input. */
function rangeInputs(html: string) {
	return html.match(/<input[^>]*type="range"[^>]*>/g) ?? [];
}

describe("Slider server render", () => {
	it("does not link Slider.Label before hydration", () => {
		const { body } = render(SliderDemo, {
			props: {
				defaultValue: 30,
				"data-testid": "root",
				label: "Volume",
				track: true,
				thumbs: [{}],
			},
		});

		const root = openingTag(body, 'data-testid="root"');
		const label = openingTag(body, 'data-testid="label"');
		const slider = openingTag(body, 'type="range"');

		expect(label).toMatch(/\sid="[^"]+"/);
		expect(root).toMatch(/\sid="[^"]+"/);
		expect(root).not.toContain("aria-labelledby");
		expect(slider).not.toContain("aria-labelledby");
	});

	it("renders each thumb's range input with its value, bounds, step and name", () => {
		const { body } = render(SliderPage, { props: { range: true, max: 80, step: 5 } });
		const [first, second] = rangeInputs(body);
		expect(first).toMatch(/\bvalue="20"/);
		expect(second).toMatch(/\bvalue="60"/);
		for (const input of [first!, second!]) {
			expect(input).toMatch(/\bmin="0"/);
			expect(input).toMatch(/\bmax="80"/);
			expect(input).toMatch(/\bstep="5"/);
			expect(input).toMatch(/\bname="volume"/);
		}
	});

	it("places a range's thumbs from their render order without an index", () => {
		const { body } = render(SliderDemo, {
			props: { defaultValue: [20, 60], thumbs: [{ "data-testid": "a" }, { "data-testid": "b" }] },
		});
		const [first, second] = rangeInputs(body);

		expect(openingTag(body, 'data-testid="a"')).toMatch(/data-index="0".*inset-inline-start: 20%/);
		expect(openingTag(body, 'data-testid="b"')).toMatch(/data-index="1".*inset-inline-start: 60%/);
		expect(first).toContain('value="20"');
		expect(second).toContain('value="60"');
	});

	it("renders the thumbs' names, value texts and orientation", () => {
		const { body } = render(SliderPage, { props: { range: true, orientation: "vertical" } });
		const [first, second] = rangeInputs(body);
		expect(first).toMatch(/\baria-label="Minimum"/);
		expect(first).toMatch(/\baria-valuetext="20 start range"/);
		expect(second).toMatch(/\baria-valuetext="60 end range"/);
		expect(first).toMatch(/\baria-orientation="vertical"/);
	});

	it("renders the formatted values in an output that isn't announced", () => {
		const { body } = render(SliderPage, { props: { range: true } });
		const output = /(<output[^>]*>)(.*?)<\/output>/s.exec(body);
		expect(output?.[1]).toContain('aria-live="off"');
		expect(withoutHydrationMarkers(output?.[2] ?? "")).toBe("20 – 60");
	});

	it("renders a disabled slider's state on its parts and inputs", () => {
		const { body } = render(SliderPage, { props: { disabled: true } });
		expect(openingTag(body, 'role="group"')).toMatch(/\bdata-disabled/);
		expect(rangeInputs(body)[0]).toMatch(/\bdisabled/);
	});

	it("renders a single pre-hydration script for edge-aligned thumbs", () => {
		const { body } = render(SliderServerLayout, {
			props: { defaultValue: [30, 40], thumbAlignment: "edge", indicator: false },
		});

		expect(body.match(/<script/g)).toHaveLength(1);
	});

	it("emits no attributes for model props", () => {
		const { body } = render(SliderPage, { props: { range: true } });
		expect(body).not.toMatch(/defaultvalue|onvaluechange|thumbcollisionbehavior|largestep/i);
	});
});
