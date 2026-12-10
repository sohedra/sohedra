<!-- The original click tests' `App` on the Combobox input, the caller of `mousedown-only` and `touchOpenDelay` (100ms with the input outside the popup): the input (`reference`) and the popup (`floating`). -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { element = "input" }: { element?: "input" | "div" } = $props();
</script>

{#snippet div({ props }: RenderSnippetProps<unknown>)}
	<div {...props} data-testid="reference">reference</div>
{/snippet}

<Combobox.Root items={["a", "b"]}>
	{#if element === "div"}
		<Combobox.Input render={div} />
	{:else}
		<Combobox.Input data-testid="reference" />
	{/if}
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup data-testid="floating">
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
