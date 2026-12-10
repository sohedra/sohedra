<!--
  The `LoggingItem` tree: an open combobox of `items`, each rendered keyed by item through a
  `render` snippet that calls `onRender` when it renders its `<div>`.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import KeyedItems from "./combobox-keyed-items.svelte";

	let { items, onRender }: { items: string[]; onRender: () => void } = $props();

	function logged() {
		onRender();
		return "";
	}
</script>

{#snippet loggingItem({ props, children }: RenderSnippetProps<unknown>)}
	<div {...props}>{logged()}{@render children?.()}</div>
{/snippet}

<Combobox.Root {items} defaultOpen>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<KeyedItems>
						{#snippet children(item: unknown)}
							<Combobox.Item value={item} render={loggingItem}>{item}</Combobox.Item>
						{/snippet}
					</KeyedItems>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
