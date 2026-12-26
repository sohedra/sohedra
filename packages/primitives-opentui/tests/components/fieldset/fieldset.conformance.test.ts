// The part contract, on Fieldset's parts.
import { Fieldset } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import FieldsetWrapper from "./fixtures/fieldset-wrapper.svelte";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
};

describeConformance("Fieldset.Root", {
	part: Fieldset.Root,

	state,
});

describeConformance("Fieldset.Legend", {
	part: Fieldset.Legend,
	wrapper: FieldsetWrapper,

	state,
});
