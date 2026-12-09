<!-- The `InlineOwnershipFixture` (combobox/store.test.tsx): an Autocomplete.Root (the combobox root in `none` selection mode, with Autocomplete.Root's defaults) named "search", whose input sits… -->
<script lang="ts">
	import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

	import { Autocomplete } from "#lib/components/autocomplete/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import StoreProbe from "./combobox-store-probe.svelte";

	let {
		inline,
		onStore,
		onObserve,
		withPopupInput = true,
	}: {
		inline: boolean;
		onStore?: (store: ComboboxStore<WebTypes>) => void;
		onObserve?: (entry: string) => void;
		withPopupInput?: boolean;
	} = $props();
</script>

<Autocomplete.Root items={["alpha", "beta"]} {inline} name="search">
	<StoreProbe {onStore} {onObserve} />
	<Autocomplete.Trigger data-testid="trigger" />
	<Autocomplete.Portal keepMounted>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				{#if withPopupInput}<Autocomplete.Input data-testid="popup-input" />{/if}
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>
