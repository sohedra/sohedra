// Toolbar.Input on Lynx, rendered as a number field's: what the field says of itself stays.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { NumberFieldRootProps } from "../../../src/index.js";
import ToolbarNumberField from "./fixtures/toolbar-number-field.svelte";

describe("Toolbar.Input", () => {
	it("leaves a number field off, or read-only", async () => {
		const props: NumberFieldRootProps = { disabled: true };
		const { rerender } = await render(ToolbarNumberField, { props });
		expect(screen.getByTestId("size").attribute("disabled")).toBe(true);
		await rerender({ disabled: false, readOnly: true });
		expect(screen.getByTestId("size").attribute("disabled")).toBe(false);
		expect(screen.getByTestId("size").attribute("readonly")).toBe(true);
	});
});
