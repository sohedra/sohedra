// Toolbar on Lynx: a press on each item, what `disabled` on the toolbar or a group turns off, and a
// separator across it.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ToolbarDemo from "./fixtures/toolbar-demo.svelte";

const tap = (id: string) => userEvent.tap(screen.getByTestId(id));

describe("Toolbar.Root", () => {
	it("hears a press on each item", async () => {
		const heard: string[] = [];
		await render(ToolbarDemo, { props: { heard } });
		for (const id of ["undo", "cut", "help", "left"]) await tap(id);
		expect(heard).toEqual(["undo", "cut", "help"]);
		expect(screen.getByTestId("left").attribute("class")).not.toContain("ui-pressed");
		expect(screen.getByTestId("help").attribute("accessibility-traits")).toBe("link");
	});

	it("turns off all items but links with disabled, or a group's own", async () => {
		const heard: string[] = [];
		const { rerender } = await render(ToolbarDemo, {
			props: { heard, disabled: true, groupOff: false },
		});
		for (const id of ["undo", "cut", "help"]) await tap(id);
		expect(heard).toEqual(["help"]);
		expect(screen.getByTestId("left").attribute("accessibility-traits")).toContain("disabled");
		await rerender({ disabled: false, groupOff: true });
		for (const id of ["undo", "cut"]) await tap(id);
		expect(heard).toEqual(["help", "undo"]);
	});

	it("has a separator across it", async () => {
		await render(ToolbarDemo);
		expect(screen.getByTestId("separator").attribute("class")).toBe("ui-orientation-vertical");
	});
});
