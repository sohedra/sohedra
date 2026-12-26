// The part contract, on Fieldset's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
	className: "ui-disabled",
};

describeConformance("Fieldset.Root", {
	state,
});

describeConformance("Fieldset.Legend", {
	wrapper: "fieldset",

	state,
});
