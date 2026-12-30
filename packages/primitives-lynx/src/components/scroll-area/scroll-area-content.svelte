<!--
  @component
  A container for the content of the scroll area. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext, ScrollAreaViewportContext } from "./scroll-area-context.js";
	import type { ScrollAreaContentProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaContentProps = $props();

	// 2. Store and context
	ScrollAreaViewportContext.get("ScrollArea.Content");
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Content");
</script>

<Part bind:ref state={scrollArea.state} attrs={scrollAreaStateMapping} user={rest} />
