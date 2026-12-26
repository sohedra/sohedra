// The part contract, on Button.
import { Button, type ButtonState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ButtonState>("Button", {
	part: Button,
	state: {
		on: { disabled: true },
		isOn: (state) => state.disabled,
	},
});
