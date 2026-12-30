import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import TabsOrphan from "./fixtures/tabs-orphan.svelte";

describe("A part of tabs out of its place", () => {
	it.each([
		["List", false, "Tabs.Root"],
		["Panel", false, "Tabs.Root"],
		["Tab", true, "Tabs.List"],
		["Indicator", true, "Tabs.List"],
	] as const)("Tabs.%s (in a root: %s) names %s in its error", async (part, isInRoot, around) => {
		await expect(render(TabsOrphan, { props: { part, isInRoot } })).rejects.toThrow(
			`<Tabs.${part}> must be placed within <${around}>`,
		);
	});
});
