<!--
  A cursor-tracking Tooltip whose `open` the page owns (`setOpen` sets it, as an app does), its
  0×0 `reference` trigger at the page's corner; the button opens it through its store with a focus
  event; `onStore` hands the store out.
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { TooltipStore } from "@sohedra/primitives-core/tooltip";

	import { Tooltip } from "#lib/components/tooltip/index.js";
	import { createChangeEventDetails, type WebTypes } from "#lib/foundation/kernel/index.js";

	import StoreProbe from "./position-tooltip-store-probe.svelte";

	let { onStore }: { onStore?: (store: TooltipStore<unknown, WebTypes>) => void } = $props();

	let open = $state(false);
	let store: TooltipStore<unknown, WebTypes> | undefined;

	export function setOpen(next: boolean) {
		open = next;
	}

	function handleStore(value: TooltipStore<unknown, WebTypes>) {
		store = value;
		onStore?.(value);
	}

	function openWithFocus() {
		const reference = document.querySelector<HTMLElement>('[data-testid="reference"]');
		store?.popup.setOpen(
			true,
			createChangeEventDetails(
				REASONS.triggerFocus,
				new FocusEvent("focus"),
				reference ?? undefined,
			),
		);
	}
</script>

<Tooltip.Root bind:open trackCursorAxis="both">
	<StoreProbe onStore={handleStore} />
	<Tooltip.Trigger
		data-testid="reference"
		delay={100000}
		style="position: fixed; top: 0; left: 0; width: 0; height: 0; padding: 0; border: 0; pointer-events: none"
	>
		Reference
	</Tooltip.Trigger>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="floating" style="pointer-events: none">Floating</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
<button data-testid="focus-open" onclick={openWithFocus}>open with focus</button>
