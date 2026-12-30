import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { MenubarState } from "../../../src/index.js";
import { drawEntry } from "../../kit/kit-entry.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";

/** The menubar, with the states it gave what is in it. */
async function draw(props: ComponentProps<typeof MenubarDemo> = {}) {
	const states: MenubarState[] = [];
	const bar = await drawEntry(MenubarDemo, { ...props, onState: (state) => states.push(state) });
	return { ...bar, state: () => states.at(-1), states };
}

describe("Menubar's state", () => {
	it("tells its orientation, whether it is modal and whether a menu is open", async () => {
		const { state, click, press } = await draw({ modal: false });
		expect(state()).toEqual({ orientation: "horizontal", modal: false, hasSubmenuOpen: false });
		await click("file");
		expect(state()).toMatchObject({ hasSubmenuOpen: true });
		await press("Escape");
		expect(state()).toMatchObject({ hasSubmenuOpen: false });
	});

	it("says all along that a menu is open while the arrows go from one to the next", async () => {
		const { states, focus, press, linesOf } = await draw();
		await focus("file");
		await press("Down");
		states.length = 0;
		await press("Left");
		await press("Left");
		expect(linesOf("edit-popup")).not.toBeNull();
		expect(states.filter(({ hasSubmenuOpen }) => !hasSubmenuOpen)).toEqual([]);
	});

	it("ends as the app takes the open menu away", async () => {
		const { props, act, state, click } = await draw({ hasView: true });
		await click("view");
		props.hasView = false;
		await act();
		expect(state()).toMatchObject({ hasSubmenuOpen: false });
	});
});
