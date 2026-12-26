// The part contract, on Radio's parts.
import { Radio, type RadioRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import RadioGroupWrapper from "../radio-group/fixtures/radio-group-wrapper.svelte";
import RadioWrapper from "./fixtures/radio-wrapper.svelte";

const isOn = ({ checked }: RadioRootState) => checked;

describeConformance("Radio.Root", {
	part: Radio.Root,
	wrapper: RadioGroupWrapper,
	props: { value: "one" },
	state: { on: { value: "one" }, isOn },
});

describeConformance("Radio.Indicator", {
	part: Radio.Indicator,
	wrapper: RadioWrapper,
	state: { on: { value: "one" }, isOn },
});
