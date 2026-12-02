// What ScrollArea's server HTML holds: the root and viewport with their attributes and the style
// that hides the native scrollbar, scrollbars and a corner left out until the viewport is
// measured in the browser (a kept-mounted scrollbar excepted), and no model prop as an attribute.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";
import ScrollAreaPage from "./fixtures/scroll-area-page.svelte";

/** The opening tag of the element whose attributes match `pattern`. */
function openingTag(html: string, pattern: string) {
	const tag = html.match(new RegExp(`<[a-z]+[^>]*${pattern}[^>]*>`))?.[0];
	if (tag === undefined) {
		throw new Error(`No element matches ${pattern}`);
	}
	return tag;
}

describe("ScrollArea server render", () => {
	it("renders the root as a presentational element with the corner size variables", () => {
		const { body } = render(ScrollAreaDemo, { props: { rootProps: { "data-testid": "root" } } });
		const root = openingTag(body, 'data-testid="root"');

		expect(root).toMatch(/\brole="presentation"/);
		expect(root).toContain("position: relative");
		expect(root).toContain("--scroll-area-corner-width: 0px");
		expect(root).toContain("--scroll-area-corner-height: 0px");
	});

	it("renders the viewport with the class that hides the native scrollbar and its own id", () => {
		const { body } = render(ScrollAreaDemo, {});
		const viewport = openingTag(body, 'data-testid="viewport"');

		expect(viewport).toMatch(/\bclass="[^"]*sohedra-disable-scrollbar/);
		expect(viewport).toContain("overflow: scroll");
		expect(viewport).toMatch(/\bdata-id="[^"]+-viewport"/);
	});

	it("renders the content as a presentational element that can't shrink below its content", () => {
		const { body } = render(ScrollAreaDemo, {
			props: { contentProps: { "data-testid": "content" } },
		});
		const content = openingTag(body, 'data-testid="content"');

		expect(content).toMatch(/\brole="presentation"/);
		expect(content).toContain("min-width: fit-content");
	});

	it("renders no scrollbar or corner before the viewport is measured", () => {
		const { body } = render(ScrollAreaPage, {});

		expect(body).not.toContain("data-orientation");
		expect(body).not.toContain("aria-hidden");
	});

	it("renders a kept-mounted scrollbar hidden from the accessibility tree, with its orientation", () => {
		const { body } = render(ScrollAreaDemo, {
			props: {
				scrollbars: [
					{
						orientation: "horizontal",
						props: { keepMounted: true, "data-testid": "scrollbar" },
					},
				],
			},
		});
		const scrollbar = openingTag(body, 'data-testid="scrollbar"');

		expect(scrollbar).toMatch(/\baria-hidden="true"/);
		expect(scrollbar).toMatch(/\bdata-orientation="horizontal"/);
		expect(scrollbar).toMatch(/\bdata-id="[^"]+-scrollbar"/);
	});

	it("emits no attributes for model props", () => {
		const { body } = render(ScrollAreaDemo, {
			props: { rootProps: { overflowEdgeThreshold: 4 } },
		});

		expect(body).not.toMatch(/overflowedgethreshold|keepmounted/i);
	});
});
