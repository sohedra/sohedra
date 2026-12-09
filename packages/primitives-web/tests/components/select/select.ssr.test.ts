// What Select's server HTML holds: the label and the closed trigger with their ids, the trigger
// not yet linked to the label, the hidden input with the value, and no popup, since the Portal
// resolves its container after mount; and every part's element, outside a Portal, while open.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import SelectPage from "./fixtures/select-page.svelte";
import SelectServerParts from "./fixtures/select-server-parts.svelte";

/** The opening tag of the element with `data-testid` `testId` in `html`. */
const openingTag = (html: string, testId: string) =>
	html.match(new RegExp(`<[a-z]+[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? "";

describe("Select server render", () => {
	it("gives the label and the trigger ids, but links the label only after hydration", () => {
		const { body } = render(SelectPage);
		const label = openingTag(body, "label");
		const trigger = openingTag(body, "trigger");

		expect(label).toMatch(/\sid="[^"]+"/);
		expect(trigger).toMatch(/\sid="[^"]+"/);
		expect(trigger).not.toContain("aria-labelledby");
	});

	it("renders the trigger closed, naming the listbox it opens, with no popup", () => {
		const { body } = render(SelectPage);
		const trigger = openingTag(body, "trigger");

		expect(trigger).toMatch(/^<button /);
		expect(trigger).toContain('role="combobox"');
		expect(trigger).toContain('aria-haspopup="listbox"');
		expect(trigger).toContain('aria-expanded="false"');
		expect(trigger).not.toContain("aria-controls");
		expect(trigger).not.toContain("data-popup-open");
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain('role="listbox"');
	});

	it("renders the hidden input with the default value, and the value in the trigger", () => {
		const { body } = render(SelectPage);

		expect(body).toMatch(/<input name="produce" value="banana" aria-hidden="true" tabindex="-1"/);
		expect(body).toMatch(/<span>(<!--[^>]*-->)*banana(<!--[^>]*-->)*<\/span>/);
	});

	it("renders every part of an open select outside a portal with its role and state", () => {
		const { body } = render(SelectServerParts);
		const html = withoutHydrationMarkers(body);

		expect(html).toMatch(/<div id="[^"]+-label">Fruit<\/div>/);
		expect(html).toMatch(/<button [^>]*data-popup-open=""[^>]*aria-expanded="true"/);
		expect(html).toMatch(/<span data-popup-open="" aria-hidden="true">▾<\/span>/);
		expect(html).toMatch(/<div data-open="" role="presentation"/);
		expect(html).toMatch(
			/<div data-open="" data-side="bottom" data-align="center" role="presentation"/,
		);
		const groupLabelId = /<div id="([^"]+)" aria-hidden="true">Fruits<\/div>/.exec(html)?.[1];
		expect(groupLabelId).toBeDefined();
		expect(html).toContain(`<div role="group" aria-labelledby="${groupLabelId}">`);
		expect(html).toContain(
			'<div role="option" aria-selected="false" tabindex="-1"><div>Apple</div>',
		);
		expect(html).toContain(
			'<div role="option" data-selected="" aria-selected="true" tabindex="-1">',
		);
		expect(html).toContain('<span data-selected="" aria-hidden="true">✓</span>');
		expect(html).toContain('<div data-orientation="horizontal" role="presentation"></div>');
		expect(html).toContain('aria-disabled="true" data-disabled=""');
		expect(html).toMatch(/data-uncentered="" style="position: absolute" aria-hidden="true"/);
		expect(html).toContain('<div data-direction="up" data-side="bottom" aria-hidden="true"');
	});

	it("renders the placeholder in the trigger while nothing is selected", () => {
		const html = render(SelectServerParts, { props: { defaultValue: null } }).body;

		expect(html).toMatch(
			/<span data-placeholder="">(<!--[^>]*-->)*Pick a fruit(<!--[^>]*-->)*<\/span>/,
		);
		expect(html).toContain('<input name="fruit" value=""');
	});

	it("renders a select that isn't modal without the page cover behind its popup", () => {
		const html = render(SelectServerParts, { props: { modal: false } }).body;

		expect(html).toContain('role="listbox"');
		expect(html).not.toContain("data-sohedra-inert");
	});
});
