import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ScrollAreaOrphan from "./fixtures/scroll-area-orphan.svelte";

describe("A part of a scroll area out of its place", () => {
	it.each([
		["Viewport", false, "ScrollArea.Root"],
		["Content", false, "ScrollArea.Viewport"],
		["Content", true, "ScrollArea.Viewport"],
	] as const)("ScrollArea.%s, in a root: %s, names %s", async (part, isInRoot, around) => {
		await expect(render(ScrollAreaOrphan, { props: { part, isInRoot } })).rejects.toThrow(
			`<ScrollArea.${part}> must be placed within <${around}>`,
		);
	});
});
