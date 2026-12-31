<!--
  A combobox whose InputGroup (or, `multiple`, whose Chips) holds the Input and either content an
  attachment moves to `document.body` (`portal`, as a nested portal renders it) or a plain `icon`
  span, optionally inside a focusable ancestor. The tree's input group holds neither.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		container,
		content,
		tabbableAncestor = false,
	}: {
		container: "group" | "chips";
		content: "portal" | "icon";
		tabbableAncestor?: boolean;
	} = $props();

	const items = $derived(container === "chips" ? ["apple"] : ["a", "b"]);

	// Moves the element to the end of the body while it is mounted, as a portal renders it.
	const toBody: Attachment<HTMLElement> = (element) => {
		document.body.append(element);
		return () => element.remove();
	};
</script>

{#snippet inner()}
	{#if content === "portal"}
		<div data-testid="portal" {@attach toBody}>Portal content</div>
	{:else}
		<span data-testid="icon">icon</span>
	{/if}
	<Combobox.Input data-testid="input" />
{/snippet}

<!-- The case needs a focusable ancestor around the parts. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div tabindex={tabbableAncestor ? 0 : undefined}>
	<Combobox.Root {items} multiple={container === "chips"}>
		{#if container === "chips"}
			<Combobox.Chips>{@render inner()}</Combobox.Chips>
		{:else}
			<Combobox.InputGroup>{@render inner()}</Combobox.InputGroup>
		{/if}
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						{#each items as item (item)}<Combobox.Item value={item}>{item}</Combobox.Item>{/each}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</div>
