// Field.Description: the control's aria-describedby, and the disabled state from Field.Item.
import { describe, expect, it } from "vitest";

import { createRenderer, screen } from "../../shim/index.js";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldItemFixture from "./fixtures/field-item-fixture.svelte";

describe("<Field.Description />", () => {
	const { render } = createRenderer();

	it("should set aria-describedby on the control automatically", async () => {
		await render(FieldFixture, { description: {} });

		expect(screen.getByRole("textbox")).toHaveAttribute(
			"aria-describedby",
			screen.getByText("Description").id,
		);
	});

	it("should preserve user aria-describedby values on the control", async () => {
		await render(FieldFixture, {
			control: { "aria-describedby": "external-description" },
			description: {},
		});

		expect(screen.getByRole("textbox").getAttribute("aria-describedby")).toBe(
			`external-description ${screen.getByText("Description").id}`,
		);
	});

	it("does not register an empty description id", async () => {
		await render(FieldFixture, {
			control: { "aria-describedby": "external-description" },
			description: { id: "" },
		});

		expect(screen.getByRole("textbox")).toHaveAttribute("aria-describedby", "external-description");
	});

	it("reflects the disabled state from Field.Item", async () => {
		await render(FieldItemFixture, { item: { disabled: true }, description: true });

		expect(screen.getByTestId("description")).toHaveAttribute("data-disabled");
	});
});
