<script lang="ts">
	import { attachRef } from "#lib/foundation/kernel/index.js";

	let { shown }: { shown: boolean } = $props();
</script>

{#if shown}
	<div {@attach attachRef(() => {})}><button data-testid="inside">A</button></div>
{/if}
