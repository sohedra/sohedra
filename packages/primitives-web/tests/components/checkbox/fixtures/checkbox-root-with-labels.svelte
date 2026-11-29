<!-- Native labels placed before the checkbox and linked with `for`, which the demo doesn't render. -->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";

	let {
		labels,
		renderButton = false,
		...rest
	}: {
		labels: { for: string; text: string }[];
		/** Renders the checkbox as a native `<button>` (pass `nativeButton` too). */
		renderButton?: boolean;
	} & CheckboxRootProps = $props();
</script>

{#each labels as label (label.for)}
	<label for={label.for}>{label.text}</label>
{/each}
{#if renderButton}
	<CheckboxRoot {...rest}>
		{#snippet render({ props })}
			<button {...props}></button>
		{/snippet}
	</CheckboxRoot>
{:else}
	<CheckboxRoot {...rest} />
{/if}
