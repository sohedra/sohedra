<!--
  @component
  A heading that labels the corresponding panel. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { AccordionItemContext } from "./accordion-context.js";
	import type { AccordionHeaderProps } from "./accordion-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AccordionHeaderProps = $props();

	// 2. Store and context
	const item = AccordionItemContext.get("Accordion.Header");
</script>

<Part bind:ref state={item.state} user={rest} />
