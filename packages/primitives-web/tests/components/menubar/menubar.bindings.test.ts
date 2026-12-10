// Menubar's context: a menubar trigger outside a Menubar throws.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import MenubarContextConsumer from "./fixtures/menubar-context-consumer.svelte";

describe("Menubar", () => {
	it("throws when the menubar context is missing", async () => {
		await expect(render(MenubarContextConsumer)).rejects.toThrow(
			"Sohedra: <Menu.Trigger> must be placed within <Menubar>.",
		);
	});
});
