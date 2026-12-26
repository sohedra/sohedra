// The part contract, on Switch.Root and Switch.Thumb.
import { Switch, type SwitchRootState, type SwitchThumbState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import SwitchThumbWrapper from "./fixtures/switch-thumb-wrapper.svelte";

describeConformance<SwitchRootState>("Switch.Root", {
	part: Switch.Root,
	state: { on: { defaultChecked: true }, isOn: (state) => state.checked },
	pressable: true,
});

describeConformance<SwitchThumbState>("Switch.Thumb", {
	part: Switch.Thumb,
	wrapper: SwitchThumbWrapper,
	state: { on: { checked: true }, isOn: (state) => state.checked },
});
