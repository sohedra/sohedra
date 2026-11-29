<!--
  @component
  A text label of the select item. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SelectItemTextState } from "./select-types.js";

	const STATE: SelectItemTextState = {};
</script>

<script lang="ts">
	import { attachRef, Part } from "../../foundation/kernel/index.js";
	import { SelectItemContext } from "./select-context.js";
	import type { SelectItemTextProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectItemTextProps = $props();

	// 2. Store and context
	const item = SelectItemContext.get("Select.ItemText");

	// 4. Own wiring
	// The item's text is what item-aligned placement lines up with the trigger's value.
	const attachText = attachRef<HTMLElement>(
		item.setTextElement,
		() => item.textElement as HTMLElement | null,
	);
</script>

<Part tag="div" bind:ref state={STATE} {@attach attachText} user={rest} />
