<!--
  @component
  A view that removes a chip when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxChipContext } from "./combobox-context.js";
	import { chipButtons } from "./combobox-marks.js";
	import type { ComboboxChipRemoveProps } from "./combobox-types.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), ...rest }: ComboboxChipRemoveProps = $props();

	// 2. Store and context
	const chip = ComboboxChipContext.get("Combobox.ChipRemove");

	// 3. Shared behaviours
	const button = useButton(() => ({
		disabled: !chip.removeInteractive(disabled),
		focusableWhenDisabled: true,
	}));

	// 4. Own wiring
	const attachment = attachmentProps(chipButtons.attach);
	/** Removes the chip. Focus stays where it is: a phone's keyboard opens for a text field only. */
	function ontap(event: PressEvent) {
		chip.remove(event, event.type === "keydown" ? "keyboard" : undefined);
	}
</script>

<Part
	bind:ref
	state={{ disabled: chip.removeDisabled(disabled) }}
	{ontap}
	{...attachment}
	user={rest}
	after={button.after}
/>
