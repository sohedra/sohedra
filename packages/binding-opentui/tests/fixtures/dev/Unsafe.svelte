<script lang="ts">
	let count = $state(0);
	const doubled = $derived(count++ * 2);
</script>

<text>{doubled}</text>
