<!--
  @component
  A box that clears the input text. Requires the menu to be wrapped in
  `Menu.FilterProvider`. Renders a `<box>` element when the input has text.
-->
<script lang="ts">
	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { MenuClearProps, MenuClearState } from "./menu-filter-types.js";
	import { useMenuFilterPart } from "./menu-filter.js";

	// 1. Props
	let { disabled: disabledProp = false, ref = $bindable(null), ...rest }: MenuClearProps = $props();

	// 2. Store and context
	const { filter } = useMenuFilterPart("Clear");
	const disabled = $derived(filter.clearDisabled(disabledProp));
	const state: MenuClearState = $derived({ disabled });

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
