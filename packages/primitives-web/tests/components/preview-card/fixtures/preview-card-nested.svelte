<!--
	A card whose popup holds another card, which the demo can't nest: `parentDefaultOpen`, `outside`
	(an "Outside" button), `triggerProps` for both triggers, and the child's `childDefaultOpen`,
	`childKeepMounted`, fixed `childOpen` (absent, the child holds it) and `childPortal`.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type { PreviewCardTriggerProps } from "#lib/components/preview-card/preview-card-types.js";

	let {
		parentDefaultOpen = false,
		childDefaultOpen = false,
		outside = false,
		triggerProps = {},
		childKeepMounted = false,
		childOpen,
		childPortal = true,
	}: {
		parentDefaultOpen?: boolean;
		childDefaultOpen?: boolean;
		outside?: boolean;
		triggerProps?: Partial<PreviewCardTriggerProps>;
		childKeepMounted?: boolean;
		childOpen?: boolean | undefined;
		childPortal?: boolean;
	} = $props();
</script>

{#snippet childParts()}
	<PreviewCard.Trigger href="#" data-testid="child-trigger" {...triggerProps}
		>Child</PreviewCard.Trigger
	>
	{#if childPortal}
		<PreviewCard.Portal keepMounted={childKeepMounted}>
			<PreviewCard.Positioner data-testid="child-positioner">
				<PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{/if}
{/snippet}

<div>
	{#if outside}
		<button type="button" data-testid="outside">Outside</button>
	{/if}

	<PreviewCard.Root defaultOpen={parentDefaultOpen}>
		<PreviewCard.Trigger href="#" data-testid="parent-trigger" {...triggerProps}
			>Parent</PreviewCard.Trigger
		>
		<PreviewCard.Portal>
			<PreviewCard.Positioner data-testid="parent-positioner">
				<PreviewCard.Popup data-testid="parent-popup">
					<div>Parent content</div>
					{#if childOpen === undefined}
						<PreviewCard.Root defaultOpen={childDefaultOpen}
							>{@render childParts()}</PreviewCard.Root
						>
					{:else}
						<PreviewCard.Root open={childOpen}>{@render childParts()}</PreviewCard.Root>
					{/if}
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
