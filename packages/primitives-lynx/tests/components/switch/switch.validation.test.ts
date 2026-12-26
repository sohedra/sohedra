// Switch in a Field on a phone, which moves no focus to it: a tap is also when the user leaves it, so
// `onBlur` validates the new value then, and its error stays.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import FormDemo from "../form/fixtures/form-demo.svelte";

const terms = () => screen.getByTestId("terms");

describe("Switch", () => {
	it("shows its error once a tap turned it off, with validationMode onBlur", async () => {
		await render(FormDemo, { props: { validationMode: "onBlur" } });
		await userEvent.tap(terms());
		expect(screen.queryByTestId("terms-missing")).toBeNull();
		await userEvent.tap(terms());
		expect(screen.getByTestId("terms-missing").text).toBe("Accept the terms");
	});
});
