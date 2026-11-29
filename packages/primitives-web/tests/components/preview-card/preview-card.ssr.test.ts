// What PreviewCard's server HTML holds: the trigger only, open for its trigger id when the card starts
// open, since the Portal resolves its container after mount; and a Backdrop rendered outside it.
import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { PreviewCard } from "#lib/components/preview-card/index.js";

import {
	type ConformanceWrapperProps,
	serverRenderProps,
} from "../../conformance/conformance-setup.js";
import ConformanceHarness from "../../conformance/fixtures/conformance-harness.svelte";
import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";
import PreviewCardRootWrapper from "./fixtures/preview-card-root-wrapper.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe("PreviewCard server render", () => {
	it("renders only the trigger of a closed preview card", () => {
		const { body } = render(PreviewCardDemo, { props: { triggerProps: { href: "#" } } });
		const tags = openingTags(body);
		expect(tags).toHaveLength(1);
		const trigger = tags[0]!;
		expect(trigger).toMatch(/^<a /);
		expect(trigger).toContain('data-testid="trigger"');
		expect(trigger).toContain('href="#"');
		expect(trigger).toMatch(/ id="[^"]+"/);
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain("Content");
		expect(trigger).not.toContain("data-popup-open");
	});

	it("renders only the trigger of a defaultOpen preview card, open for its id", () => {
		const { body } = render(PreviewCardDemo, {
			props: {
				rootProps: { defaultOpen: true, defaultTriggerId: "trigger-1" },
				triggerProps: { href: "#", id: "trigger-1" },
			},
		});
		const tags = openingTags(body);
		expect(tags).toHaveLength(1);
		const trigger = tags[0]!;
		expect(trigger).toMatch(/^<a /);
		expect(trigger).toContain('data-testid="trigger"');
		expect(trigger).toContain('href="#"');
		expect(trigger).toMatch(/ id="[^"]+"/);
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain("Content");
		expect(trigger).toContain('id="trigger-1"');
		expect(trigger).toContain("data-popup-open");
	});

	it("renders a Backdrop beside the Portal open, letting the pointer through", () => {
		const props = serverRenderProps({
			part: PreviewCard.Backdrop as Component<Record<string, unknown>>,
			wrapper: PreviewCardRootWrapper as Component<ConformanceWrapperProps>,
			defaultTag: "div",
			server: { part: { url: "", name: "PreviewCard.Backdrop" } },
			state: { attribute: "data-open", on: { open: true }, off: { open: false }, isOn: () => true },
		});
		const { body } = render(ConformanceHarness, { props });
		const [backdrop] = openingTags(body).filter((tag) => tag.includes('data-testid="part"'));
		expect(backdrop).toContain("data-open");
		expect(backdrop).toContain("pointer-events: none");
	});
});
