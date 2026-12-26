// The part contract, on Checkbox's parts.
import type { CheckboxRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const isOn = ({ checked }: CheckboxRootState) => checked;

describeConformance("Checkbox.Root", {
	state: { on: { defaultChecked: true }, off: { checked: false }, isOn, className: "ui-checked" },
	readPress: (part) => part.attribute("class"),
});

describeConformance("Checkbox.Indicator", {
	wrapper: "checkbox",
	state: { on: { checked: true }, isOn, className: "ui-checked" },
});
