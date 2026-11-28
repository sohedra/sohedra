<!--
  A switch inside a parent `<div>` with a click handler, an ancestor the demo doesn't render; with
  `renderButton`, the switch is a native `<button>` (pass `nativeButton` too). Sized so a real
  pointer can press it.
-->
<script lang="ts">
	import type { SwitchRootProps } from "#lib/components/switch/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let {
		onParentClick,
		renderButton = false,
		style = "display: inline-block; width: 16px; height: 16px",
		...rest
	}: {
		onParentClick?: (event: MouseEvent) => void;
		renderButton?: boolean;
	} & SwitchRootProps = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div onclick={onParentClick}>
	{#if renderButton}
		<SwitchRoot {style} {...rest}>
			{#snippet render({ props })}
				<button {...props}></button>
			{/snippet}
		</SwitchRoot>
	{:else}
		<SwitchRoot {style} {...rest} />
	{/if}
</div>
