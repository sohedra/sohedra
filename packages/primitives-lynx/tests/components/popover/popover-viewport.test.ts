// Popover.Viewport on Lynx: it creates its content anew for each trigger the open popover moves to,
// and gives it its state: the direction it moved in stays.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Viewport", () => {
	it("creates the content anew when the popover moves to another trigger", async () => {
		const contents: string[] = [];
		await render(PopoverParts, { props: { contents } });
		const outer = screen.getByTestId("outer-trigger");
		const other = screen.getByTestId("other-trigger");
		await fireEvent.layout(outer, { left: 24, top: 60, width: 100, height: 40 });
		await fireEvent.layout(other, { left: 224, top: 60, width: 100, height: 40 });
		await userEvent.tap(outer);
		await userEvent.tap(other);
		expect(contents).toEqual(["from the trigger", "from the other"]);
		expect(screen.getByTestId("viewport-state")).toHaveTextContent("from the other:false:right");
	});
});
