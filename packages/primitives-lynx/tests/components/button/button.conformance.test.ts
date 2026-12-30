// The part contract, on Button.
import type { ButtonState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ButtonState>("Button", {
	state: {
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
		className: "ui-disabled",
	},
});
