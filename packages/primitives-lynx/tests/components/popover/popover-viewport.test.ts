// Popover.Viewport on Lynx: it creates its content anew for each trigger the open popover moves to,
// and gives it its state: the direction it moved in stays.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, report } from "../../kit/kit-layout.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Viewport", () => {
	it("creates the content anew when the popover moves to another trigger", async () => {
		const contents: string[] = [];
		await render(PopoverParts, { props: { contents } });
		await report(byId("outer-trigger"), { left: 24, top: 60, width: 100, height: 40 });
		await report(byId("other-trigger"), { left: 224, top: 60, width: 100, height: 40 });
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("other-trigger"));
		expect(contents).toEqual(["from the trigger", "from the other"]);
		expect(byId("viewport-state").textContent?.trim()).toBe("from the other:false:right");
	});
});
