// Toggle in the terminal: a press turns it on and off through its binding; a disabled one and a
// canceled change keep it as it was.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import ToggleDemo from "./fixtures/toggle-demo.svelte";

async function draw(props: { disabled?: boolean; refuses?: boolean } = {}) {
	const setup = await drawn(ToggleDemo, props);
	await setup.renderOnce();
	return async () => {
		await setup.mockMouse.click(1, 0);
		flushSync();
		await setup.renderOnce();
		return setup.captureCharFrame().split("\n")[1]!.trimEnd();
	};
}

describe("Toggle", () => {
	it("turns on and off, and says so to its binding", async () => {
		const press = await draw();
		expect(await press()).toBe("bold");
		expect(await press()).toBe("plain");
	});

	it.each([{ disabled: true }, { refuses: true }])("stays as it was with %o", async (props) => {
		const press = await draw(props);
		expect(await press()).toBe("plain");
	});
});
