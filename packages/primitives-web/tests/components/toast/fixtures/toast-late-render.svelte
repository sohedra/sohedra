<!-- A Title, Description or Action whose only content is what its render snippet places: `text`, which may arrive later. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { part, text = "" }: { part: "title" | "description" | "action"; text?: string } = $props();

	const toast = { id: "late" };
</script>

{#snippet heading({ props }: RenderSnippetProps<Toast.Title.State>)}
	<h3 data-testid="part" {...props}>{text}</h3>
{/snippet}

{#snippet paragraph({ props }: RenderSnippetProps<Toast.Description.State>)}
	<p data-testid="part" {...props}>{text}</p>
{/snippet}

{#snippet button({ props }: RenderSnippetProps<Toast.Action.State>)}
	<button data-testid="part" {...props}>{text}</button>
{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast} data-testid="root">
			{#if part === "title"}
				<Toast.Title render={heading} />
			{:else if part === "description"}
				<Toast.Description render={paragraph} />
			{:else}
				<Toast.Action render={button} />
			{/if}
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
