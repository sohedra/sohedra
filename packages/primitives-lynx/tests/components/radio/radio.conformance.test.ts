// The part contract, on Radio's parts.
import type { RadioRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const isOn = ({ checked }: RadioRootState) => checked;

describeConformance("Radio.Root", {
	wrapper: "radio-group",
	props: { value: "one" },
	state: { on: { value: "one" }, isOn, off: { value: "two" }, className: "ui-checked" },
});

describeConformance("Radio.Indicator", {
	wrapper: "radio",
	state: { on: { value: "one" }, isOn, className: "ui-checked" },
});
