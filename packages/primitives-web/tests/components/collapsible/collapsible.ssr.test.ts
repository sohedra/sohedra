// Collapsible's server HTML: an open collapsible's trigger names its panel, a closed one's panel
// is left out unless kept mounted, and a hiddenUntilFound panel is hidden until found.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

/** The attributes of the first element with `marker` (an attribute or a role) in `body`. */
function attributesOf(body: string, marker: string): string | undefined {
	return new RegExp(`<\\w+\\b([^>]*${marker}[^>]*)>`).exec(body)?.[1];
}

describe("Collapsible server render", () => {
	it("renders an open collapsible with the trigger naming its panel", () => {
		const { body } = render(CollapsibleDemo, {
			props: { rootProps: { defaultOpen: true }, panelProps: { "data-testid": "panel" } },
		});
		const trigger = attributesOf(body, 'aria-expanded="true"')!;
		const panel = attributesOf(body, 'data-testid="panel"')!;

		expect(trigger).toContain('data-panel-open=""');
		expect(/aria-controls="([^"]+)"/.exec(trigger)?.[1]).toBe(/ id="([^"]+)"/.exec(panel)?.[1]);
		expect(panel).toContain('data-open=""');
		expect(panel).not.toContain("hidden");
	});

	it("leaves a closed panel out, and renders a kept-mounted one hidden", () => {
		const closed = render(CollapsibleDemo, { props: { panelProps: { "data-testid": "panel" } } });
		expect(closed.body).not.toContain('data-testid="panel"');
		expect(attributesOf(closed.body, 'aria-expanded="false"')).not.toContain("aria-controls");

		const kept = render(CollapsibleDemo, {
			props: { panelProps: { keepMounted: true, "data-testid": "panel" } },
		});
		expect(attributesOf(kept.body, 'data-testid="panel"')).toMatch(/\bhidden=""/);
	});

	it("renders a closed hiddenUntilFound panel hidden until found", () => {
		const { body } = render(CollapsibleDemo, {
			props: { panelProps: { hiddenUntilFound: true, "data-testid": "panel" } },
		});
		expect(attributesOf(body, 'data-testid="panel"')).toContain('hidden="until-found"');
	});
});
