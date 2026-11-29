<!-- The `DynamicLabels`: keyed titles and descriptions that change, then go away. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let phase = $state(0);
</script>

{#if phase < 2}
	{#key phase}<Dialog.Title>Title {phase + 1}</Dialog.Title>{/key}
	{#key phase}<Dialog.Description>Description {phase + 1}</Dialog.Description>{/key}
{/if}
<button onclick={() => (phase += 1)}>Change labels</button>
