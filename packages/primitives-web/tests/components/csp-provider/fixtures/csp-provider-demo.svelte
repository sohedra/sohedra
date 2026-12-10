<!--
  The canonical CSPProvider: an open Select (Trigger with Value, Portal, Positioner, Popup, one
  Item) in a CSPProvider with `providerProps` when given, without one otherwise.
-->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { Select } from "#lib/components/select/index.js";

	let { providerProps }: { providerProps?: CSPProvider.Props } = $props();
</script>

{#snippet select()}
	<Select.Root defaultOpen>
		<Select.Trigger aria-label="Fruit">
			<Select.Value />
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup>
					<Select.Item value="a">a</Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

{#if providerProps}
	<CSPProvider {...providerProps}>{@render select()}</CSPProvider>
{:else}
	{@render select()}
{/if}
