import { render } from "@sohedra/svelte-lynx/testing";
import { expect, it } from "vitest";

import SwitchOrphan from "./fixtures/switch-orphan.svelte";

it("Switch.Thumb names Switch.Root in its error outside one", async () => {
	await expect(render(SwitchOrphan)).rejects.toThrow(
		"<Switch.Thumb> must be placed within <Switch.Root>",
	);
});
