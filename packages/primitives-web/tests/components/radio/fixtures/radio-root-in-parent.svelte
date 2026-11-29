<!--
  A radio inside a parent `<div>` with a click handler, an ancestor the demo doesn't render, alone
  in a group; with `renderButton`, the radio is a native `<button>` (pass `nativeButton` too).
  Sized so a real pointer can press it.
-->
<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let {
		onParentClick,
		renderButton = false,
		style = "display: inline-block; width: 16px; height: 16px",
		...rest
	}: {
		onParentClick?: (event: MouseEvent) => void;
		renderButton?: boolean;
		style?: string;
	} & Record<string, unknown> = $props();
</script>

<RadioGroup>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div onclick={onParentClick}>
		{#if renderButton}
			<RadioRoot value="a" {style} {...rest}>
				{#snippet render({ props })}
					<button {...props}></button>
				{/snippet}
			</RadioRoot>
		{:else}
			<RadioRoot value="a" {style} {...rest} />
		{/if}
	</div>
</RadioGroup>
