<!--
  A Popover portalled into a container offset from the page inside a scrolling element, which the
  demo cannot do: it portals to the body. The Root renders once the container is bound, so the
  portal never starts in the body.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let {
		keepMounted = false,
		defaultOpen = false,
	}: { keepMounted?: boolean; defaultOpen?: boolean } = $props();

	let container: HTMLDivElement | null = $state(null);
</script>

<div data-testid="scroller" style="margin-left: 200px; width: 180px; height: 200px; overflow: auto">
	<div bind:this={container} style="position: relative; padding: 80px 16px">
		{#if container}
			<Popover.Root {defaultOpen}>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal {container} {keepMounted}>
					<Popover.Positioner data-testid="positioner" side="top" sideOffset={8}>
						<Popover.Popup style="width: 140px; padding: 12px">
							<a href="#details">Learn more</a>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		{/if}
	</div>
</div>
