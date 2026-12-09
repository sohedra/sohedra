<!--
  An open dialog whose Title or Description renders its own element, which the demo can't: `id`
  sets its id, `removeId` drops it. `two` renders an older part (`old-<part>`, by `withOld`,
  through that element by `oldRender`) before a newer one (`new-<part>`).
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		id,
		removeId = false,
		two = false,
		withOld = true,
		oldRender = false,
	}: {
		part: "title" | "description";
		id?: string;
		removeId?: boolean;
		two?: boolean;
		withOld?: boolean;
		oldRender?: boolean;
	} = $props();

	const Label = $derived(part === "title" ? Dialog.Title : Dialog.Description);
</script>

{#snippet own({ props, children }: RenderSnippetProps<unknown>)}
	<svelte:element
		this={part === "title" ? "h2" : "p"}
		{...props}
		id={removeId ? undefined : (id ?? props.id)}
	>
		{@render children?.()}
	</svelte:element>
{/snippet}

<Dialog.Root open modal={false}>
	<Dialog.Portal>
		<Dialog.Popup>
			{#if two}
				{#if withOld}
					<Label id="old-{part}" render={oldRender ? own : undefined}>Old</Label>
				{/if}
				<Label id="new-{part}">New</Label>
			{:else}
				<Label render={own}>{part === "title" ? "Title" : "Description"}</Label>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
