// Radio.Root on Lynx: outside a group there is nothing to select, so a tap changes nothing.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import RadioDemo from "./fixtures/radio-demo.svelte";

describe("Radio.Root", () => {
	it("stays off outside a group", async () => {
		await render(RadioDemo);
		await userEvent.tap(screen.getByTestId("radio"));
		expect(screen.getByTestId("radio").attribute("class")).toBe("ui-unchecked");
	});
});
