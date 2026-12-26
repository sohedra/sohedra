// Field.Error on Lynx: the messages of `validate`, a line each, or its own words; gone once the value
// is right.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import FieldDemo from "./fixtures/field-demo.svelte";

const validity = () => screen.getByTestId("validity").text;

describe("Field.Error", () => {
	it("shows each message of validate on a line of its own", async () => {
		const validate = (value: unknown) => (value === "ab" ? null : ["Too short", "No"]);
		await render(FieldDemo, { props: { validate, validationMode: "onChange" } });
		expect(validity()).toBe("?");
		const control = screen.getByTestId("control");
		await userEvent.type(control, "a");
		expect(screen.getByTestId("error").text).toBe("Too short\nNo");
		expect(validity()).toBe("invalid");
		await userEvent.type(control, "b");
		await expect.poll(() => screen.queryByTestId("error")).toBeNull();
		expect(validity()).toBe("valid");
	});

	it("shows its own words for a missing value", async () => {
		await render(FieldDemo, { props: { validationMode: "onChange", value: "a" } });
		await userEvent.clear(screen.getByTestId("control"));
		expect(screen.getByTestId("missing").text).toBe("Enter a name");
	});
});
