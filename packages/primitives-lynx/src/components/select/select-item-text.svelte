<!--
  @component
  The text of a select's item. Renders a `<text>` element.
-->
<script module lang="ts">
	import type { SelectItemTextState } from "./select-types.js";

	const STATE: SelectItemTextState = {};
</script>

<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { SelectItemContext } from "./select-context.js";
	import type { SelectItemTextProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectItemTextProps = $props();

	// 2. Store and context
	const item = SelectItemContext.get("Select.ItemText");

	// 4. Own wiring
	const attachment = attachmentProps((element) => {
		item.setTextElement(element);
		return () => item.setTextElement(null);
	});
</script>

<Part tag="text" bind:ref state={STATE} {...attachment} user={rest} />
