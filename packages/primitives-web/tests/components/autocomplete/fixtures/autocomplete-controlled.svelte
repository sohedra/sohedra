<!--
  An Autocomplete whose app owns `value` (bound), with a button that sets it to "ba" from outside:
  the app's own state, which the tree's getter-only binding can't hold.
-->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		mode,
		items,
		onValueChange,
	}: {
		mode: "none" | "list" | "inline" | "both";
		items?: string[];
		onValueChange?: (value: string) => void;
	} = $props();

	let value = $state("");
</script>

<button type="button" onclick={() => (value = "ba")}>update value</button>
<Autocomplete.Root {mode} {items} bind:value onValueChange={(next) => onValueChange?.(next)}>
	<Autocomplete.Input />
	{#if items}
		<Autocomplete.Portal>
			<Autocomplete.Positioner>
				<Autocomplete.Popup>
					<Autocomplete.List>
						<Autocomplete.Collection>
							{#snippet children(item: string)}
								<Autocomplete.Item value={item}>{item}</Autocomplete.Item>
							{/snippet}
						</Autocomplete.Collection>
					</Autocomplete.List>
				</Autocomplete.Popup>
			</Autocomplete.Positioner>
		</Autocomplete.Portal>
	{/if}
</Autocomplete.Root>
