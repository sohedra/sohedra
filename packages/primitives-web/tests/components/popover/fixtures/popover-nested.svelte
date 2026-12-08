<!--
  A "Parent" popover whose popup holds an "Inside parent" button and one `inner` popup, which the
  demo can't nest: a "Child" popover (`childHover`, `childKeepMounted`, a fixed `childOpen`,
  `childPortal`), a preview card or a tooltip. `parentHover` opens the parent on hover.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let {
		inner = "popover",
		parentHover = false,
		parentDefaultOpen = false,
		childHover = false,
		childKeepMounted = false,
		childOpen,
		childPortal = true,
		outside = false,
	}: {
		inner?: "popover" | "preview-card" | "tooltip";
		parentHover?: boolean;
		parentDefaultOpen?: boolean;
		childHover?: boolean;
		childKeepMounted?: boolean;
		/** The child popover's `open`, which the page holds; absent, the child holds it. */
		childOpen?: boolean | undefined;
		childPortal?: boolean;
		outside?: boolean;
	} = $props();
</script>

{#snippet childParts()}
	<Popover.Trigger openOnHover={childHover} delay={0} closeDelay={0}>Child</Popover.Trigger>
	{#if childPortal}
		<Popover.Portal keepMounted={childKeepMounted}>
			<Popover.Positioner data-testid="child-positioner">
				<Popover.Popup data-testid="child">Child content</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	{/if}
{/snippet}

<div>
	{#if outside}<button type="button">Outside</button>{/if}
	<Popover.Root defaultOpen={parentDefaultOpen}>
		<Popover.Trigger openOnHover={parentHover} delay={0} closeDelay={0}>Parent</Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner data-testid="parent-positioner">
				<Popover.Popup data-testid="parent">
					<button type="button">Inside parent</button>
					{#if inner === "popover"}
						{#if childOpen === undefined}
							<Popover.Root>{@render childParts()}</Popover.Root>
						{:else}
							<Popover.Root open={childOpen}>{@render childParts()}</Popover.Root>
						{/if}
					{:else if inner === "preview-card"}
						<PreviewCard.Root>
							<PreviewCard.Trigger href="#" delay={0}>Card</PreviewCard.Trigger>
							<PreviewCard.Portal>
								<PreviewCard.Positioner>
									<PreviewCard.Popup data-testid="card-popup">Card content</PreviewCard.Popup>
								</PreviewCard.Positioner>
							</PreviewCard.Portal>
						</PreviewCard.Root>
					{:else}
						<Tooltip.Root>
							<Tooltip.Trigger delay={0}>Tooltip</Tooltip.Trigger>
							<Tooltip.Portal>
								<Tooltip.Positioner>
									<Tooltip.Popup data-testid="tooltip-popup">Hint</Tooltip.Popup>
								</Tooltip.Positioner>
							</Tooltip.Portal>
						</Tooltip.Root>
					{/if}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</div>
