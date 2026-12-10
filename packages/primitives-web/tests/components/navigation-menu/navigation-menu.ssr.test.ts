// What NavigationMenu's server HTML holds: the closed menu's navigation, list and collapsed
// triggers, and content that stays in the HTML only when it is kept mounted.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import NavigationMenuContentCases from "./fixtures/navigation-menu-content-cases.svelte";
import NavigationMenuPage from "./fixtures/navigation-menu-page.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe("NavigationMenu server render", () => {
	it("renders a closed menu as a navigation with a list of items and collapsed triggers", () => {
		const { body } = render(NavigationMenuPage);
		const tags = openingTags(body);

		expect(tags[0]).toMatch(/^<nav /);
		expect(tags[0]).toContain('aria-label="Main"');
		expect(tags.filter((tag) => tag.startsWith("<ul"))).toHaveLength(1);
		expect(tags.filter((tag) => tag.startsWith("<li"))).toHaveLength(3);
		const triggers = tags.filter((tag) => tag.startsWith("<button"));
		expect(triggers).toHaveLength(2);
		for (const trigger of triggers) {
			expect(trigger).toContain('aria-expanded="false"');
		}
	});

	describe("NavigationMenu.Content", () => {
		const count = (body: string) => body.match(/data-testid="content-1"/g)?.length ?? 0;

		it("keeps the content mounted (hidden) in the DOM when keepMounted is true", () => {
			const { body } = render(NavigationMenuContentCases, { props: { keepMounted: true } });
			expect(count(body)).toBe(1);
		});

		it("does not keep the content mounted in the DOM when keepMounted is false", () => {
			const { body } = render(NavigationMenuContentCases, { props: { keepMounted: false } });
			expect(count(body)).toBe(0);
		});
	});
});
