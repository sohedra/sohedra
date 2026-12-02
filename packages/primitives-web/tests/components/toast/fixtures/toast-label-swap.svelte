<!-- An old and a new Toast.Title or Toast.Description in one Root, shown by `parts`. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { part, parts }: { part: "title" | "description"; parts: "old" | "both" | "new" } = $props();

	const Part = $derived(part === "title" ? Toast.Title : Toast.Description);
</script>

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root toast={{ id: "test" }} data-testid="root">
			{#if parts !== "new"}<Part id="old-part">Old</Part>{/if}
			{#if parts !== "old"}<Part id="new-part">New</Part>{/if}
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
