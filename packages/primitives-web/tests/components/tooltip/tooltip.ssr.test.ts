// What Tooltip's server HTML holds: the trigger only, open for its trigger id when the tooltip
// starts open, since the Portal resolves its container after mount.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import TooltipDemo from "./fixtures/tooltip-demo.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe("Tooltip server render", () => {
	it("renders only the trigger of a closed tooltip", () => {
		const { body } = render(TooltipDemo, { props: {} });
		const tags = openingTags(body);
		expect(tags).toHaveLength(1);
		const trigger = tags[0]!;
		expect(trigger).toMatch(/^<button /);
		expect(trigger).toContain('data-testid="trigger"');
		expect(trigger).toContain('type="button"');
		expect(trigger).toMatch(/ id="[^"]+"/);
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain("Content");
		expect(trigger).not.toContain("data-popup-open");
	});

	it("renders only the trigger of a defaultOpen tooltip, open for its id", () => {
		const { body } = render(TooltipDemo, {
			props: {
				rootProps: { defaultOpen: true, defaultTriggerId: "trigger-1" },
				triggerProps: { id: "trigger-1" },
			},
		});
		const tags = openingTags(body);
		expect(tags).toHaveLength(1);
		const trigger = tags[0]!;
		expect(trigger).toMatch(/^<button /);
		expect(trigger).toContain('data-testid="trigger"');
		expect(trigger).toContain('type="button"');
		expect(trigger).toMatch(/ id="[^"]+"/);
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain("Content");
		expect(trigger).toContain('id="trigger-1"');
		expect(trigger).toContain("data-popup-open");
	});
});
