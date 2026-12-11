// Switch.Thumb on the terminal: its content reads the switch's state.
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";

describe("Switch.Thumb", () => {
	it("gives its content the switch's state", async () => {
		const setup = await drawn(SwitchDemo, { checked: true });
		await setup.renderOnce();
		expect(setup.captureCharFrame().split("\n")[0]!.trimEnd()).toBe("[on]");
	});
});
