<!--
  The `App`s whose value is their own state, bound to a combobox of directly rendered
  items (apple, banana, cherry) with the selected index probe, and a button after it that sets
  the value to `nextValue` (`data-testid` `buttonTestId`).
-->
<script lang="ts">
	import type { ComboboxRootHighlightEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";

	let {
		nextValue,
		buttonTestId,
		onItemHighlighted,
	}: {
		nextValue: string | null;
		buttonTestId: string;
		onItemHighlighted?: (item: unknown, details: ComboboxRootHighlightEventDetails) => void;
	} = $props();

	let value: string | null = $state("banana");
</script>

<div>
	<Combobox.Root bind:value {onItemHighlighted}>
		<Combobox.Input data-testid="input" />
		<IndexProbe />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Item value="apple">apple</Combobox.Item>
						<Combobox.Item value="banana">banana</Combobox.Item>
						<Combobox.Item value="cherry">cherry</Combobox.Item>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
	<button type="button" data-testid={buttonTestId} onclick={() => (value = nextValue)}>Set</button>
</div>
