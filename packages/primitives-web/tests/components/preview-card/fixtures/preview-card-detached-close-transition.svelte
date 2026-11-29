<!--
  Two detached triggers with their own open delays and a closing card that animates, which the
  demo can't give: `trigger1Delay` and `trigger2Delay` are the triggers' `delay`.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type { PreviewCardHandle } from "#lib/components/preview-card/preview-card-types.js";

	let {
		handle,
		trigger1Delay,
		trigger2Delay,
	}: {
		handle: PreviewCardHandle<number>;
		trigger1Delay: number;
		trigger2Delay?: number | undefined;
	} = $props();
</script>

<!-- svelte-ignore a11y_autofocus -->
<button type="button" aria-label="Initial focus" autofocus></button>
<PreviewCard.Trigger href="#" {handle} payload={1} delay={trigger1Delay}
	>Trigger 1</PreviewCard.Trigger
>
{#if trigger2Delay !== undefined}
	<PreviewCard.Trigger href="#" {handle} payload={2} delay={trigger2Delay}
		>Trigger 2</PreviewCard.Trigger
	>
{/if}

<PreviewCard.Root {handle}>
	{#snippet children({ payload })}
		<PreviewCard.Portal keepMounted>
			<PreviewCard.Positioner>
				<PreviewCard.Popup data-testid="popup">
					<span data-testid="content">{payload}</span>
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{/snippet}
</PreviewCard.Root>
