// The part contract, on NumberField's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { readOnly: true },
	isOn: ({ readOnly }: { readOnly: boolean }) => readOnly,
	className: "ui-readonly",
};

describeConformance("NumberField.Root", { state });
describeConformance("NumberField.Group", { wrapper: "number-field", state });
describeConformance("NumberField.Increment", { wrapper: "number-field", state });
describeConformance("NumberField.Decrement", { wrapper: "number-field", state });
describeConformance("NumberField.ScrubArea", { wrapper: "number-field", state });
describeConformance("NumberField.Input", { wrapper: "number-field", tag: "input", state });
