<!--
  @component
  A wrapper for the input and its associated controls. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import {
		attachmentProps,
		keepLayout,
		lynxPlatform,
		Part,
	} from "../../foundation/kernel/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxInputGroupProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxInputGroupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.InputGroup");

	// 4. Own wiring
	/** A press beside the controls in the group focuses the input and opens the popup. */
	function ontap(event: LynxTouchEvent) {
		const { input, trigger, clear } = combobox.elements;
		const target = event.target;
		if ([input, trigger, clear].some((control) => control?.contains(target))) return;
		combobox.inputEditing.pressAround(event, () => {
			if (input) lynxPlatform.focus.focus(input);
		});
	}
	// The popup is measured against the group: Android then takes a view it had merged into its parent out
	// again, and with it the focus of the field inside.
	/** @workaround measured-view-blurs kind=lynx-bug delete-when="boundingClientRect on Android leaves a flattened view as it is" */
	const unmerged = { flatten: false };
	const attachment = attachmentProps((element) => {
		combobox.elements.setInputGroup(element);
		return () => combobox.elements.setInputGroup(null);
	});
</script>

<Part
	bind:ref
	state={combobox.inputGroupState}
	attrs={comboboxControlStateMapping}
	ignore-focus
	{...unmerged}
	{ontap}
	onlayoutchange={keepLayout}
	{...attachment}
	user={rest}
/>
