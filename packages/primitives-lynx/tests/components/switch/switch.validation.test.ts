// Switch in a Field on a phone, which moves no focus to it: a tap is also when the user leaves it, so
// `onBlur` validates the new value then, and its error stays.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import SwitchField from "./fixtures/switch-field.svelte";

const tap = () => userEvent.tap(screen.getByTestId("switch"));

describe("Switch with validationMode onBlur", () => {
	it("shows the error of validate after a tap", async () => {
		await render(SwitchField, { props: { validate: () => "Not now" } });
		await tap();
		expect(screen.getByTestId("error").text).toBe("Not now");
	});

	it("shows the error of an async validate", async () => {
		await render(SwitchField, { props: { validate: async () => "Not now" } });
		await tap();
		await expect.poll(() => screen.queryByTestId("error")?.text).toBe("Not now");
	});

	it("is missing once a tap turned it off, if it is required", async () => {
		await render(SwitchField, { props: { defaultChecked: true, required: true } });
		await tap();
		expect(screen.getByTestId("missing").text).toBe("Turn it on");
	});
});
