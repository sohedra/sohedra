<!--
  A Toast.Title or Description whose render snippet places its own element and content, which
  `toast-label-in-root` can't: `id` sets its id, `removeId` drops it. `two` renders an older part
  (`old-part`, through that element by `oldRender`) before a newer one (`new-part`).
-->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		id,
		removeId = false,
		two = false,
		oldRender = false,
	}: {
		part: "title" | "description";
		id?: string;
		removeId?: boolean;
		two?: boolean;
		oldRender?: boolean;
	} = $props();

	const Label = $derived(part === "title" ? Toast.Title : Toast.Description);
</script>

{#snippet own({ props, children }: RenderSnippetProps<Toast.Title.State>)}
	<div {...props} id={removeId ? undefined : (id ?? props.id)}>
		{#if two}{@render children?.()}{:else}render prop content{/if}
	</div>
{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root toast={{ id: "test" }} data-testid="root">
			{#if two}
				<Label id="old-part" render={oldRender ? own : undefined}>Old</Label>
				<Label id="new-part">New</Label>
			{:else}
				<Label render={own} />
			{/if}
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
