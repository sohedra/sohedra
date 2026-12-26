// Field.Control on Lynx: its field's state follows it, and in `onBlur` mode leaving it validates.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import FieldDemo from "./fixtures/field-demo.svelte";

const classes = () => String(screen.getByTestId("field").attribute("class")).split(" ");

describe("Field.Control", () => {
	it("gives its field its state", async () => {
		await render(FieldDemo);
		await fireEvent(screen.getByTestId("control"), "focus", { value: "" });
		expect(classes()).toContain("ui-focused");
		await userEvent.type(screen.getByTestId("control"), "Ada");
		expect(classes()).toEqual(expect.arrayContaining(["ui-touched", "ui-dirty", "ui-filled"]));
		expect(classes()).not.toContain("ui-focused");
	});

	it("validates as it is left with validationMode onBlur, and again as it is fixed", async () => {
		await render(FieldDemo, { props: { validationMode: "onBlur", value: "A" } });
		const control = screen.getByTestId("control");
		await userEvent.clear(control);
		expect(screen.getByTestId("missing")).toHaveTextContent("Enter a name");
		expect(classes()).toContain("ui-invalid");
		await userEvent.type(control, "B");
		await expect.poll(() => screen.queryByTestId("missing")).toBeNull();
		expect(classes()).toContain("ui-valid");
	});

	it("takes nothing while its field is disabled", async () => {
		await render(FieldDemo, { props: { disabled: true } });
		expect(screen.getByTestId("control").attribute("disabled")).toBe(true);
	});

	it("isn't missing a value the user can't give, while it is read-only", async () => {
		const control = { readonly: true };
		await render(FieldDemo, { props: { validationMode: "onBlur", control } });
		await fireEvent(screen.getByTestId("control"), "blur", { value: "" });
		expect(screen.queryByTestId("missing")).toBeNull();
	});
});
