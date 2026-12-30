import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import * as entry from "../../../src/components/context-menu/index.js";
import * as menu from "../../../src/components/menu/index.js";
import ContextMenuOrphan from "./fixtures/context-menu-orphan.svelte";

describe("ContextMenu's exports", () => {
	it("have the parts in one namespace, most of them Menu's", () => {
		const own = Object.entries(entry.ContextMenu).filter(
			([name, part]) => part !== (menu.Menu as Record<string, unknown>)[name],
		);
		expect(own.map(([name]) => name).sort()).toEqual(["Root", "Trigger"]);
		expect(Object.keys(entry.ContextMenu).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"CheckboxItem",
			"CheckboxItemIndicator",
			"Group",
			"GroupLabel",
			"Item",
			"Popup",
			"Portal",
			"Positioner",
			"RadioGroup",
			"RadioItem",
			"RadioItemIndicator",
			"Root",
			"Separator",
			"SubmenuRoot",
			"SubmenuTrigger",
			"Trigger",
		]);
	});

	it("name the root a trigger is without", async () => {
		await expect(render(ContextMenuOrphan)).rejects.toThrow(
			"<ContextMenu.Trigger> must be placed within <ContextMenu.Root>",
		);
	});
});
