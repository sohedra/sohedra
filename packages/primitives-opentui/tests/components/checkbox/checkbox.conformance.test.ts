// The part contract, on Checkbox's parts.
import { Checkbox, type CheckboxRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import CheckboxWrapper from "./fixtures/checkbox-wrapper.svelte";

const isOn = ({ checked }: CheckboxRootState) => checked;

describeConformance("Checkbox.Root", {
	part: Checkbox.Root,
	state: { on: { defaultChecked: true }, isOn },
	pressable: "space",
});

describeConformance("Checkbox.Indicator", {
	part: Checkbox.Indicator,
	wrapper: CheckboxWrapper,
	state: { on: { checked: true }, isOn },
});
