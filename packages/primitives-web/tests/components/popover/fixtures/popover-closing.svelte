<!--
  A Popover whose popup takes 10 s to animate out, with a button inside it and buttons around it,
  which the demo cannot do: it has no exit animation. `modal` goes to the Root.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import type { PopoverRootProps } from "#lib/components/popover/popover-types.js";

	let { modal }: { modal?: PopoverRootProps["modal"] } = $props();
</script>

<button type="button">Before</button>
<Popover.Root {modal}>
	<Popover.Trigger>Toggle</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner data-testid="positioner">
			<Popover.Popup class="closing-popup" data-testid="popup">
				<button type="button">Inside</button>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<button type="button">After</button>

<style>
	:global(.closing-popup[data-ending-style]) {
		opacity: 0;
		transition: opacity 10s linear;
	}
</style>
