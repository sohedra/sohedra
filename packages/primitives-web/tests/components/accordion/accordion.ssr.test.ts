// Accordion's server HTML: an open item's trigger and panel name each other, items render the index
// they take in render order, and a closed panel is left out unless kept mounted.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import AccordionDemo from "./fixtures/accordion-demo.svelte";

/** The attributes of the first element with `marker` (an attribute or a role) in `body`. */
function attributesOf(body: string, marker: string): string | undefined {
	return new RegExp(`<\\w+\\b([^>]*${marker}[^>]*)>`).exec(body)?.[1];
}

describe("Accordion server render", () => {
	it("renders an open item's trigger and its region naming each other", () => {
		const { body } = render(AccordionDemo, {
			props: { rootProps: { defaultValue: [0] }, items: [{ itemProps: { value: 0 } }] },
		});
		const trigger = attributesOf(body, 'aria-expanded="true"')!;
		const panel = attributesOf(body, 'role="region"')!;

		expect(/aria-controls="([^"]+)"/.exec(trigger)?.[1]).toBe(/ id="([^"]+)"/.exec(panel)?.[1]);
		expect(/aria-labelledby="([^"]+)"/.exec(panel)?.[1]).toBe(/ id="([^"]+)"/.exec(trigger)?.[1]);
		expect(trigger).toContain('data-index="0"');
		expect(panel).toContain('data-open=""');
	});

	it("renders each item's index in render order before the items register", () => {
		const { body } = render(AccordionDemo, { props: { items: [{}, {}] } });
		const indices = [...body.matchAll(/<button\b[^>]*data-index="(-?\d+)"/g)].map((m) => m[1]);

		expect(indices).toEqual(["0", "1"]);
	});

	it("leaves a closed panel out, and renders it hidden when the root keeps panels mounted", () => {
		const closed = render(AccordionDemo, { props: { items: [{}] } });
		expect(closed.body).not.toContain('role="region"');

		const kept = render(AccordionDemo, {
			props: { rootProps: { keepMounted: true }, items: [{}] },
		});
		expect(attributesOf(kept.body, 'role="region"')).toMatch(/\bhidden=""/);
	});
});
