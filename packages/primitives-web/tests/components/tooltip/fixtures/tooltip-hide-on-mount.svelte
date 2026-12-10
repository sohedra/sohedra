<!-- Calls `hide` once mounted, as part of tooltip-lone-trigger.svelte. -->
<script lang="ts">
	let { hide }: { hide: () => void } = $props();

	// Hides the sibling trigger right after mounting.
	$effect(() => {
		hide();
	});
</script>
