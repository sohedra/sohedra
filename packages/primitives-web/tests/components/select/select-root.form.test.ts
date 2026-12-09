// Select.Root's hidden input type, through the shared suite: `hidden` while the select takes no
// part in a form, else a text input; a bound inputRef's focus goes to the trigger.

import { byTestId, describeHiddenInputType } from "../../conformance/conformance-hidden-input.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectInField from "./fixtures/select-in-field.svelte";
import SelectInputRef from "./fixtures/select-input-ref.svelte";

describeHiddenInputType("Select.Root", () => ({
	demo: SelectDemo,
	inField: SelectInField,
	inputRef: SelectInputRef,
	focusTarget: byTestId("trigger"),
}));
