import { render } from "@sohedra/svelte-lynx/testing";
import { expect, it } from "vitest";

import ToolbarOrphan from "./fixtures/toolbar-orphan.svelte";

it.each(["Button", "Group", "Input", "Link", "Separator"] as const)(
	"Toolbar.%s names Toolbar.Root in its error outside one",
	async (part) => {
		await expect(render(ToolbarOrphan, { props: { part } })).rejects.toThrow(
			`<Toolbar.${part}> must be placed within <Toolbar.Root>`,
		);
	},
);
