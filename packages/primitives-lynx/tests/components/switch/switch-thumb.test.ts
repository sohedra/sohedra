// Switch.Thumb on Lynx: its content reads the switch's state.
import { render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import SwitchDemo from "./fixtures/switch-demo.svelte";

describe("Switch.Thumb", () => {
	it("gives its content the switch's state", async () => {
		await render(SwitchDemo, { props: { checked: true } });
		expect(screen.getByText("on")).toBeTruthy();
	});
});
