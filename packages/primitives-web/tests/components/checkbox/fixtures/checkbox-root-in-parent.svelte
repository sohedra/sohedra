<!--
  A checkbox inside a parent `<div>` with a click handler, an ancestor the demo doesn't render; with
  `renderButton`, the checkbox is a native `<button>` (pass `nativeButton` too). Sized so a real
  pointer can press it.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";

	let {
		onParentClick,
		renderButton = false,
		style = "display: inline-block; width: 16px; height: 16px",
		...rest
	}: {
		onParentClick?: (event: MouseEvent) => void;
		renderButton?: boolean;
	} & CheckboxRootProps = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div onclick={onParentClick}>
	{#if renderButton}
		<CheckboxRoot {style} {...rest}>
			{#snippet render({ props })}
				<button {...props}></button>
			{/snippet}
		</CheckboxRoot>
	{:else}
		<CheckboxRoot {style} {...rest} />
	{/if}
</div>
