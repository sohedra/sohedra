// Field.Description: how it joins the control's own aria-describedby, and the disabled state of its
// Field.Item.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import FieldDemo from "./fixtures/field-demo.svelte";
import FieldItemState from "./fixtures/field-item-state.svelte";
import FieldLabelRender from "./fixtures/field-label-render.svelte";
import FieldSsrFields from "./fixtures/field-ssr-fields.svelte";

describe("Field.Description", () => {
	it("follows the control's own aria-describedby", async () => {
		const screen = await render(FieldDemo, {
			control: { "aria-describedby": "external-description" },
		});
		const control = screen.getByRole("textbox");
		await expect.element(screen.getByText("Description")).toBeInTheDocument();

		expect(control.element().getAttribute("aria-describedby")).toBe(
			`external-description ${screen.getByText("Description").element().id}`,
		);
	});

	it("describes nothing in a field rendered without a description", async () => {
		const screen = await render(FieldSsrFields);

		await expect.element(screen.getByTestId("control-b")).not.toHaveAttribute("aria-describedby");
	});

	it("leaves an empty id out of the control's aria-describedby", async () => {
		const screen = await render(FieldDemo, {
			control: { "aria-describedby": "external-description" },
			description: { id: "" },
		});

		await expect
			.element(screen.getByRole("textbox"))
			.toHaveAttribute("aria-describedby", "external-description");
	});

	it("shows the disabled state of its Field.Item", async () => {
		const screen = await render(FieldItemState, { item: { disabled: true }, description: true });

		await expect.element(screen.getByTestId("description")).toHaveAttribute("data-disabled");
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the control is described by when it is %s",
			async (id) => {
				const screen = await render(FieldDemo, { description: { id } });

				const descriptionId = screen.getByTestId("description").element().id;
				expect(descriptionId).not.toBe("");
				await expect
					.element(screen.getByRole("textbox"))
					.toHaveAttribute("aria-describedby", descriptionId);
			},
		);
	});

	describe("prop: render", () => {
		it("describes the control with the id of its render element", async () => {
			const screen = await render(FieldLabelRender, { part: "description", id: "custom" });

			await expect.element(screen.getByText("Message")).toHaveAttribute("id", "custom");
			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-describedby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			const screen = await render(FieldLabelRender, { part: "description", removeId: true });

			await expect.element(screen.getByText("Message")).not.toHaveAttribute("id");
			await expect.element(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
		});
	});
});
