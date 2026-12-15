// The password-field entry's types: the event a form-submit change carries.
import { describe, expectTypeOf, it } from "vitest";

import type { PasswordFieldRootChangeEventDetails } from "#lib/components/password-field/index.js";

describe("exports", () => {
	it("types the event of a form-submit change as a submit event, and a reset's as an event", () => {
		type Details = PasswordFieldRootChangeEventDetails;
		expectTypeOf<
			Extract<Details, { reason: "form-submit" }>["event"]
		>().toEqualTypeOf<SubmitEvent>();
		expectTypeOf<
			Extract<Details, { reason: "form-reset" }>["event"]
		>().not.toEqualTypeOf<SubmitEvent>();
		expectTypeOf<Details["reason"]>().toEqualTypeOf<"none" | "form-submit" | "form-reset">();
	});
});
