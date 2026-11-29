<!--
  A Tooltip open from its controlled `open` whose only trigger, which claims it on registering, a
  sibling's effect hides right after it mounts, which the demo can't do. `onOpenChange` sees each
  change before the parent's `open` takes it; `onStore` hands the store out.
-->
<script lang="ts">
	import type { TooltipStore } from "@sohedra/primitives-core/tooltip";

	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipRootChangeEventDetails } from "#lib/components/tooltip/tooltip-types.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import StoreProbe from "../../../foundation/position/fixtures/position-tooltip-store-probe.svelte";
	import TooltipHideOnMount from "./tooltip-hide-on-mount.svelte";

	let {
		onOpenChange,
		onStore,
	}: {
		onOpenChange: (open: boolean, details: TooltipRootChangeEventDetails) => void;
		onStore: (store: TooltipStore<unknown, WebTypes>) => void;
	} = $props();

	let open = $state(true);
	let triggerVisible = $state(true);

	function handleOpenChange(next: boolean, details: TooltipRootChangeEventDetails) {
		onOpenChange(next, details);
		open = next;
	}
</script>

<Tooltip.Root {open} onOpenChange={handleOpenChange}>
	<StoreProbe {onStore} />
	{#if triggerVisible}
		<Tooltip.Trigger data-testid="trigger">Trigger</Tooltip.Trigger>
		<TooltipHideOnMount hide={() => (triggerVisible = false)} />
	{/if}
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="floating">Tooltip</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
