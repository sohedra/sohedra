// NumberField.Group: the group the field's parts sit in.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

describe("NumberField.Group", () => {
	it("has the group role", async () => {
		const screen = await render(NumberFieldDemo);
		expect(screen.getByRole("group").query()).not.toBe(null);
	});
});
