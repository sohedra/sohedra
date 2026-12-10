// What OTPField's server HTML holds: the hidden validation input's pattern and length rules, the
// slots' unique ids, each slot's character, and which slot is the tab stop before hydration.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import OTPFieldDemo from "./fixtures/otp-field-demo.svelte";

/** The `<input>` tags of the server HTML, as attribute maps. */
function inputs(body: string) {
	return Array.from(body.matchAll(/<input\b([^>]*)>/g), ([, attributes]) =>
		Object.fromEntries(
			Array.from(attributes!.matchAll(/([\w-]+)(?:="([^"]*)")?/g), ([, name, value]) => [
				name,
				value ?? "",
			]),
		),
	);
}

function hiddenInput(body: string) {
	return inputs(body).find((input) => input.name === "otp");
}

describe("OTPField server render", () => {
	it("renders the hidden validation input with an alphanumeric pattern", () => {
		const { body } = render(OTPFieldDemo, {
			props: { name: "otp", required: true, validationType: "alphanumeric" },
		});

		expect(hiddenInput(body)).toBeDefined();
		expect(hiddenInput(body)?.pattern).toBe("[a-zA-Z0-9]{6}");
	});

	it("renders visible inputs with unique ids", () => {
		const { body } = render(OTPFieldDemo, { props: { id: "verification-code" } });

		expect(
			inputs(body)
				.filter((input) => input["aria-hidden"] !== "true")
				.map((input) => input.id),
		).toEqual([
			"verification-code",
			"verification-code-2",
			"verification-code-3",
			"verification-code-4",
			"verification-code-5",
			"verification-code-6",
		]);
	});

	it("renders a hidden validation input with the provided length", () => {
		const { body } = render(OTPFieldDemo, { props: { name: "otp", required: true } });

		expect(hiddenInput(body)).toMatchObject({
			minlength: "6",
			maxlength: "6",
			pattern: "\\d{6}",
		});
	});

	it("renders each slot's character and the active slot", () => {
		const { body } = render(OTPFieldDemo, { props: { defaultValue: "12" } });
		const slots = inputs(body).filter((input) => input["aria-hidden"] !== "true");

		expect(slots.map((input) => input.value ?? "")).toEqual(["1", "2", "", "", "", ""]);
		expect(slots.map((input) => input.tabindex)).toEqual(["-1", "-1", "0", "-1", "-1", "-1"]);
	});
});
