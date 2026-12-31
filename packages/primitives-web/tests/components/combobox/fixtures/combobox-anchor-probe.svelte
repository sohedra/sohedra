<!-- A combobox with an input, a trigger and a store probe beside them: what reads the store's anchor. -->
<script lang="ts">
	import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

	import { Combobox } from "#lib/components/combobox/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import StoreProbe from "./combobox-store-probe.svelte";

	let { onStore }: { onStore: (store: ComboboxStore<WebTypes>) => void } = $props();
</script>

<Combobox.Root items={["apple", "banana"]}>
	<StoreProbe {onStore} />
	<Combobox.Input data-testid="input" />
	<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
