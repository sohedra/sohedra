<!--
  Native labels placed before a radio and linked with `for`, which the demo doesn't render; the
  radio alone in a group, a native `<button>` with `renderButton` (pass `nativeButton` too).
-->
<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let {
		labels,
		renderButton = false,
		...rest
	}: {
		labels: { for: string; text: string }[];
		renderButton?: boolean;
	} & Record<string, unknown> = $props();
</script>

{#each labels as label (label.for)}
	<label for={label.for}>{label.text}</label>
{/each}
<RadioGroup>
	{#if renderButton}
		<RadioRoot value="a" {...rest}>
			{#snippet render({ props })}
				<button {...props}></button>
			{/snippet}
		</RadioRoot>
	{:else}
		<RadioRoot value="a" {...rest} />
	{/if}
</RadioGroup>
