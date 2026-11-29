<!-- The "pointerdown removal" Test: a focused popup button that removes itself on pointerdown. -->
<script lang="ts">
	import Root2TestDialog from "./dialog-variants-plain.svelte";

	let { variant = "contained" }: { variant?: "contained" | "detached" | "multiple" } = $props();

	let showButton = $state(true);
</script>

{#snippet children()}
	{#if showButton}
		<button data-testid="remove" onpointerdown={() => (showButton = false)}>
			Remove on pointer down
		</button>
	{/if}
{/snippet}

<Root2TestDialog
	{variant}
	rootProps={{ defaultOpen: true, modal: "trap-focus" }}
	popupChildren={children}
/>
