<!--
  A Popover whose trigger is a Toolbar.Button, between two other toolbar buttons: the demo renders
  no toolbar. With `portalInside`, the Portal moves the popup into an element inside the toolbar.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let { portalInside = false }: { portalInside?: boolean } = $props();

	let container: HTMLElement | null = $state(null);

	// The render props type `id` as possibly `null`, which the trigger's props don't allow: an open
	// typing gap, so the spread drops the props' type here.
	const untyped = (props: object): object => props;
</script>

<Toolbar.Root>
	<Toolbar.Button>First</Toolbar.Button>
	<Popover.Root>
		<Toolbar.Button>
			{#snippet render({ props, children })}
				<Popover.Trigger {...untyped(props)}>{@render children?.()}</Popover.Trigger>
			{/snippet}
			Open
		</Toolbar.Button>
		<Popover.Portal container={portalInside ? (container ?? undefined) : undefined}>
			<Popover.Positioner>
				<Popover.Popup>
					<button type="button">Inside</button>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<Toolbar.Button>Last</Toolbar.Button>
	<div bind:this={container}></div>
</Toolbar.Root>
