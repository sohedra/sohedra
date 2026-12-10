// What Drawer's server HTML holds: the trigger only, closed, whether or not the drawer starts open,
// since the Portal resolves its container after mount.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import DrawerDemo from "./fixtures/drawer-demo.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe.each([
	{ name: "closed drawer", defaultOpen: false },
	{ name: "defaultOpen drawer", defaultOpen: true },
])("$name server render", ({ defaultOpen }) => {
	it("renders only the outside button and the trigger, closed", () => {
		const { body } = render(DrawerDemo, { props: { rootProps: { defaultOpen } } });
		const tags = openingTags(body);
		expect(tags).toHaveLength(2);
		const trigger = tags[1]!;
		expect(trigger).toMatch(/^<button /);
		expect(trigger).toContain('aria-haspopup="dialog"');
		expect(trigger).toContain('aria-expanded="false"');
		expect(trigger).not.toContain("aria-controls");
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain('role="dialog"');
	});
});
