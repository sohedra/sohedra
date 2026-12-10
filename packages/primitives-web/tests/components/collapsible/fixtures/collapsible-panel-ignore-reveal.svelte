<!--
	A controlled `hiddenUntilFound` Collapsible whose owner ignores find-in-page reveals (reason
	`none`) but takes the trigger's changes; the demo can't decline one reason only. `rerender` adds
	a button that makes the Panel re-evaluate its props (its `style` reads the click count).
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { Collapsible } from "#lib/components/collapsible/index.js";

	let {
		panelClass,
		panelStyle,
		rerender = false,
	}: { panelClass: string; panelStyle?: string; rerender?: boolean } = $props();

	let open = $state(false);
	let renders = $state(0);

	function style() {
		void renders;
		return panelStyle;
	}
</script>

{#if rerender}
	<button type="button" onclick={() => (renders += 1)}>Rerender</button>
{/if}

<Collapsible.Root
	bind:open={() => open, () => {}}
	onOpenChange={(nextOpen, eventDetails) => {
		// Opts out of find-in-page reveals while still honoring the trigger.
		if (eventDetails.reason === REASONS.none) {
			return;
		}
		open = nextOpen;
	}}
>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	<Collapsible.Panel class={panelClass} data-testid="panel" hiddenUntilFound {style}>
		{PANEL_CONTENT}
	</Collapsible.Panel>
</Collapsible.Root>
