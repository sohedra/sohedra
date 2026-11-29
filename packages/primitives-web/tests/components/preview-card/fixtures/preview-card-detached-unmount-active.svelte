<!--
  Detached triggers with payloads, the first of which the test removes while it owns the open card (`removeFirstTrigger`), which the demo can't do.
  An initially open Root on trigger 1 of two payload triggers, which `removeFirstTrigger()`
  unmounts. `handle` puts the triggers outside the Root; otherwise they are inside it.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type {
		PreviewCardHandle,
		PreviewCardRootProps,
	} from "#lib/components/preview-card/preview-card-types.js";

	let {
		handle,
		onOpenChange,
	}: {
		handle?: PreviewCardHandle<number> | undefined;
		onOpenChange?: PreviewCardRootProps<number>["onOpenChange"];
	} = $props();

	let showFirstTrigger = $state(true);

	export function removeFirstTrigger() {
		showFirstTrigger = false;
	}
</script>

{#snippet initialFocus()}
	<!-- svelte-ignore a11y_autofocus -->
	<button type="button" aria-label="Initial focus" autofocus></button>
{/snippet}

{#snippet triggers()}
	<div style="display: flex; gap: 120px">
		{#if showFirstTrigger}
			<PreviewCard.Trigger href="#" {handle} id="trigger-1" payload={1} delay={0}
				>Trigger 1</PreviewCard.Trigger
			>
		{/if}
		<PreviewCard.Trigger href="#" {handle} id="trigger-2" payload={2} delay={0}
			>Trigger 2</PreviewCard.Trigger
		>
	</div>
{/snippet}

{#snippet portal(payload: number | undefined)}
	<PreviewCard.Portal>
		<PreviewCard.Positioner side="bottom" align="start">
			<PreviewCard.Popup>
				<span data-testid="content">{payload}</span>
			</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
{/snippet}

<div style="padding: 50px">
	{#if handle}
		{@render initialFocus()}
		{@render triggers()}
		<PreviewCard.Root {handle} defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
			{#snippet children({ payload })}
				{@render portal(payload)}
			{/snippet}
		</PreviewCard.Root>
	{:else}
		<PreviewCard.Root defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
			{#snippet children({ payload }: { payload: number | undefined })}
				{@render initialFocus()}
				{@render triggers()}
				{@render portal(payload)}
			{/snippet}
		</PreviewCard.Root>
	{/if}
</div>
