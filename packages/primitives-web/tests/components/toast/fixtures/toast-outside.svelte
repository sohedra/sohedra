<!-- A part outside the context it needs: an Arrow without a Positioner, a Title or Description without a Root. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { part }: { part: "arrow" | "title" | "description" } = $props();
</script>

<Toast.Provider>
	{#if part === "arrow"}
		<Toast.Arrow />
	{:else}
		<Toast.Viewport>
			{#if part === "title"}<Toast.Title />{:else}<Toast.Description />{/if}
		</Toast.Viewport>
	{/if}
</Toast.Provider>
