<!--
  @component
  Enables RTL behavior for Sohedra components. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { DirectionContext, DirectionSetting } from "../../foundation/kernel/index.js";
	import type { DirectionProviderProps } from "./direction-provider-types.js";

	// 1. Props
	let { direction = "ltr", children }: DirectionProviderProps = $props();

	// 2. Store and context
	DirectionContext.set(new DirectionSetting(() => direction));
</script>

{@render children?.()}
