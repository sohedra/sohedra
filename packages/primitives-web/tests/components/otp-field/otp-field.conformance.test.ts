// The part contract of OTPField.Root alone, and of OTPField.Input in a Root whose `disabled` the
// suite toggles.
import type { Component } from "svelte";

import { OTPField } from "#lib/components/otp-field/index.js";
import type {
	OTPFieldInputState,
	OTPFieldRootState,
} from "#lib/components/otp-field/otp-field-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import OTPFieldRootWrapper from "./fixtures/otp-field-root-wrapper.svelte";

/** The otp-field entry, where the server finds each part. */
const OTP_FIELD = new URL("../../../src/components/otp-field/index.ts", import.meta.url).href;

const disabledState = {
	attribute: "data-disabled",
	on: { disabled: true },
	off: { disabled: false },
	isOn: (state: { disabled: boolean }) => state.disabled,
};

/** OTPField.Root with one slot; its `disabled` is `data-disabled`. */
const rootSetup: ConformanceSetup<OTPFieldRootState> = {
	part: OTPField.Root as unknown as Component<Record<string, unknown>>,
	props: { length: 1 },
	defaultTag: "div",
	server: { part: { url: OTP_FIELD, name: "OTPField.Root" } },
	state: disabledState,
};

describeConformance("OTPField.Root", () => rootSetup);

/** OTPField.Input as the second slot of a Root (see the wrapper). */
const inputSetup: ConformanceSetup<OTPFieldInputState> = {
	part: OTPField.Input as unknown as Component<Record<string, unknown>>,
	wrapper: OTPFieldRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "input",
	childless: true,
	server: {
		part: { url: OTP_FIELD, name: "OTPField.Input" },
		wrapper: {
			url: new URL("./fixtures/otp-field-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: disabledState,
	axe: {
		disable: {
			label:
				"the wrapper renders OTPField without a Field.Label or `<label>`; the a11y test labels it",
		},
	},
};

describeConformance("OTPField.Input", () => inputSetup);
