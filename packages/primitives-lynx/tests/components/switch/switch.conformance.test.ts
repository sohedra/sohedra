// The part contract, on Switch.Root and Switch.Thumb.
import type { SwitchRootState, SwitchThumbState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const checked = {
	on: { checked: true },
	off: { checked: false },
	isOn: (state: { checked: boolean }) => state.checked,
	className: "ui-checked",
};

describeConformance<SwitchRootState>("Switch.Root", {
	state: { ...checked, on: { defaultChecked: true, checked: undefined } },
	readPress: (part) => part.text,
});

describeConformance<SwitchThumbState>("Switch.Thumb", {
	wrapper: "switch-thumb",
	state: checked,
});
