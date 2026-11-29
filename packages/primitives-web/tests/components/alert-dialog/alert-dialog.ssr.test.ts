// What AlertDialog's server HTML holds: the trigger only, closed, whether or not it starts open,
// since the Portal resolves its container after mount.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import AlertDialogServer from "./fixtures/alert-dialog-server.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe.each([
	{ name: "closed alert dialog", defaultOpen: false },
	{ name: "defaultOpen alert dialog", defaultOpen: true },
])("$name server render", ({ defaultOpen }) => {
	it("renders only the trigger, closed", () => {
		const { body } = render(AlertDialogServer, { props: { defaultOpen } });
		const tags = openingTags(body);
		expect(tags).toHaveLength(1);
		const trigger = tags[0]!;
		expect(trigger).toMatch(/^<button /);
		expect(trigger).toContain('data-testid="trigger"');
		expect(trigger).toContain('aria-haspopup="dialog"');
		expect(trigger).toContain('aria-expanded="false"');
		expect(trigger).not.toContain("aria-controls");
		expect(trigger).not.toContain("data-popup-open");
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain('role="alertdialog"');
	});
});
