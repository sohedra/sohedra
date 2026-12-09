<!--
  A combobox whose label (Combobox.Label labelling the trigger, the input inside the popup) or
  group label renders its own element: with `id` set, the element's id; with `removeId`, an element
  that drops the id it is given.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		id,
		removeId = false,
	}: { part: "label" | "group-label"; id?: string; removeId?: boolean } = $props();
</script>

{#snippet own({ props, children }: RenderSnippetProps<unknown>)}
	<div {...props} id={removeId ? undefined : (id ?? (props.id as string | undefined))}>
		{@render children?.()}
	</div>
{/snippet}

{#if part === "label"}
	<Combobox.Root>
		<Combobox.Label render={own}>Fruit</Combobox.Label>
		<Combobox.Trigger>Open</Combobox.Trigger>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.Input />
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{:else}
	<Combobox.Root open>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Group>
							<Combobox.GroupLabel render={own}>Test group</Combobox.GroupLabel>
							<Combobox.Item value="a">a</Combobox.Item>
						</Combobox.Group>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{/if}
