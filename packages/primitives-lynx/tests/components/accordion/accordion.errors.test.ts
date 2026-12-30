import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import AccordionOrphan from "./fixtures/accordion-orphan.svelte";

describe("A part of an accordion out of its place", () => {
	it.each([
		["Item", "Accordion.Root"],
		["Header", "Accordion.Item"],
		["Trigger", "Accordion.Item"],
		["Panel", "Accordion.Root"],
	] as const)("Accordion.%s names %s in its error", async (part, around) => {
		await expect(render(AccordionOrphan, { props: { part } })).rejects.toThrow(
			`<Accordion.${part}> must be placed within <${around}>`,
		);
	});

	it.each(["Header", "Trigger", "Panel"] as const)(
		"Accordion.%s right in the root names Accordion.Item",
		async (part) => {
			await expect(render(AccordionOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
				`<Accordion.${part}> must be placed within <Accordion.Item>`,
			);
		},
	);
});
