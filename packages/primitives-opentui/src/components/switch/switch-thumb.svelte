<!--
  @component
  The movable part of the switch that indicates whether the switch is on or off. Renders a
  `<box>`.
-->
<script lang="ts">
	import { SwitchRootContext } from "./switch-context.js";
	import type { SwitchThumbProps } from "./switch-types.js";

	// 1. Props
	let { children, ...rest }: SwitchThumbProps = $props();

	// 2. Store and context
	const sw = SwitchRootContext.get("Switch.Thumb");
</script>

<box {...rest}>{@render children?.({ state: sw.state })}</box>
