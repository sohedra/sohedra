<!--
  @component
  A box that clears the input text, not the selected value. Requires the select to be wrapped in
  `Select.FilterProvider`. Renders a `<box>` element when the input has text.
-->
<script lang="ts">
	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { useSelectFilterPart } from "./select-filter.js";
	import type { SelectClearProps, SelectClearState } from "./select-types.js";

	// 1. Props
	let {
		disabled: disabledProp = false,
		ref = $bindable(null),
		...rest
	}: SelectClearProps = $props();

	// 2. Store and context
	const { filter } = useSelectFilterPart("Clear");
	const disabled = $derived(filter.clearDisabled(disabledProp));
	const state: SelectClearState = $derived({ disabled });

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	/** Clears the text. The input keeps focus, or takes it. */
	function onPress(event: PressEvent) {
		filter.clear({ disabled: disabledProp }, event);
		filter.inputElement?.focus();
	}
</script>

{#if filter.query.shown !== ""}
	<Part bind:ref {state} {onPress} user={rest} after={[button.after, { focusable: false }]} />
{/if}
