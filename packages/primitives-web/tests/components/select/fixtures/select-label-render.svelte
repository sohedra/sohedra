<!--
  A select whose Label (naming the trigger) or GroupLabel (in an open select, naming its group)
  renders its own element, which the other fixtures can't: with `id` set, the element's id; with
  `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		id,
		removeId = false,
	}: { part: "label" | "group-label"; id?: string; removeId?: boolean } = $props();
</script>

{#snippet own({ props, children }: RenderSnippetProps<unknown>)}
	<div {...props} id={removeId ? undefined : (id ?? props.id)}>{@render children?.()}</div>
{/snippet}

{#if part === "label"}
	<Select.Root>
		<Select.Label render={own}>Fruit</Select.Label>
		<Select.Trigger />
	</Select.Root>
{:else}
	<Select.Root open>
		<Select.Group>
			<Select.GroupLabel render={own}>Test group</Select.GroupLabel>
		</Select.Group>
	</Select.Root>
{/if}
