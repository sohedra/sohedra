<!--
  Several triggers inside the Root with payloads, which the demo's triggers don't carry.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let {
		content,
		popupTestId,
		trigger2Delay = 0,
	}: {
		content: "label" | "plain" | "span";
		popupTestId?: string;
		trigger2Delay?: number;
	} = $props();
</script>

<PreviewCard.Root>
	{#snippet children({ payload }: { payload: number | undefined })}
		<!-- svelte-ignore a11y_autofocus -->
		<button type="button" aria-label="Initial focus" autofocus></button>
		<PreviewCard.Trigger href="#" delay={0} payload={content === "plain" ? undefined : 1}>
			Trigger 1
		</PreviewCard.Trigger>
		<PreviewCard.Trigger
			href="#"
			delay={trigger2Delay}
			payload={content === "plain" ? undefined : 2}
		>
			Trigger 2
		</PreviewCard.Trigger>

		<PreviewCard.Portal>
			<PreviewCard.Positioner>
				<PreviewCard.Popup data-testid={popupTestId}>
					{#if content === "label"}
						Content: {payload}
					{:else if content === "plain"}
						Content
					{:else}
						<span data-testid="content">{payload}</span>
					{/if}
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{/snippet}
</PreviewCard.Root>
