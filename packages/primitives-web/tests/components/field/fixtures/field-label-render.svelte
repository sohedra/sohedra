<!--
  A field whose Label, Description or Error renders its own element, which the demo can't: with
  `id` set, the element's id; with `removeId`, an element that drops the id it is given. `partId`
  is the part's own `id` prop. The field is invalid, so the error shows.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		id,
		removeId = false,
		partId,
	}: {
		part: "label" | "description" | "error";
		id?: string;
		removeId?: boolean;
		partId?: string;
	} = $props();
</script>

{#snippet own({ props, children }: RenderSnippetProps<unknown>)}
	<svelte:element
		this={part === "label" ? "label" : part === "description" ? "p" : "div"}
		{...props}
		id={removeId ? undefined : (id ?? props.id)}
	>
		{@render children?.()}
	</svelte:element>
{/snippet}

<Field.Root invalid>
	<Field.Control />
	{#if part === "label"}
		<Field.Label id={partId} render={own}>Label</Field.Label>
	{:else if part === "description"}
		<Field.Description id={partId} render={own}>Message</Field.Description>
	{:else}
		<Field.Error id={partId} match render={own}>Message</Field.Error>
	{/if}
</Field.Root>
