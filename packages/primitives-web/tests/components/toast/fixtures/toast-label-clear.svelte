<!-- A Toast.Title or Toast.Description whose content a button clears. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { part }: { part: "title" | "description" } = $props();

	const Part = $derived(part === "title" ? Toast.Title : Toast.Description);
	let cleared = $state(false);
</script>

{#snippet content()}Toast content{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root toast={{ id: "test" }} data-testid="root">
			<Part id="part" children={cleared ? undefined : content} />
		</Toast.Root>
	</Toast.Viewport>
	<button type="button" onclick={() => (cleared = true)}>clear</button>
</Toast.Provider>
