// Popover.Portal on Lynx: a kept-mounted portal has its positioner before it opens and after it
// closes, hidden.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

/** What is at the page's root, also what `screen` leaves out: a popup's layer that is hidden. */
function atRoot(): string[] {
	return screen.getByTestId("page").parent!.children.map(({ tag }) => tag);
}

describe("Popover.Portal", () => {
	it("is there only while open", async () => {
		await render(PopoverParts);
		expect(atRoot()).toEqual(["scroll-view"]);
		await openOuter();
		expect(atRoot()).toEqual(["scroll-view", "overlay"]);
	});

	it("keeps its positioner with keepMounted, hidden while closed", async () => {
		await render(PopoverParts, { props: { keepMounted: true } });
		expect(atRoot()).toEqual(["scroll-view", "overlay"]);
		expect(screen.queryByTestId("outer-positioner")).toBeNull();
		const positioner = await openOuter();
		await userEvent.tap(screen.getByTestId("outside"));
		expect(atRoot()).toEqual(["scroll-view", "overlay"]);
		expect(positioner).toHaveStyle({ display: "none" });
	});
});
