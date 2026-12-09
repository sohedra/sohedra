// What Menu's server HTML holds: the trigger only, closed, whether the menu starts closed or open,
// since the Portal resolves its container after mount; and no Empty message for a filterable menu.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import MenuFilterRootCSsrEmpty from "./fixtures/menu-filter-root-c-ssr-empty.svelte";
import MenuTriggerSsrMenu from "./fixtures/menu-trigger-ssr-menu.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe("Menu server render", () => {
	describe.each([
		{ name: "closed menu", defaultOpen: false },
		{ name: "defaultOpen menu", defaultOpen: true },
	])("$name", ({ defaultOpen }) => {
		it("renders only the trigger, closed", () => {
			const { body } = render(MenuTriggerSsrMenu, { props: { defaultOpen } });
			const tags = openingTags(body);

			expect(tags).toHaveLength(1);
			const trigger = tags[0]!;
			expect(trigger).toMatch(/^<button /);
			expect(trigger).toContain('data-testid="trigger"');
			expect(trigger).toContain('type="button"');
			expect(trigger).toContain('aria-haspopup="menu"');
			expect(trigger).toContain('aria-expanded="false"');
			expect(trigger).not.toContain("aria-controls");
			expect(trigger).not.toContain("data-popup-open");
			expect(body).not.toContain("data-sohedra-portal");
			expect(body).not.toContain('role="menu"');
		});
	});

	it("leaves the empty state out of the server markup", () => {
		const { body } = render(MenuFilterRootCSsrEmpty);

		expect(body).not.toContain("No actions found");
		expect(body).not.toContain('data-testid="empty"');
	});
});
