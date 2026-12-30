import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import CollapsibleOrphan from "./fixtures/collapsible-orphan.svelte";

describe("A part of a collapsible out of its place", () => {
	it.each(["Trigger", "Panel"] as const)(
		"Collapsible.%s names Collapsible.Root in its error",
		async (part) => {
			await expect(render(CollapsibleOrphan, { props: { part } })).rejects.toThrow(
				`<Collapsible.${part}> must be placed within <Collapsible.Root>`,
			);
		},
	);
});
