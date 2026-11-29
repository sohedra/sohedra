<!--
  A Progress.Label whose id a button changes and which another button removes: the demo's label
  takes no id and stays.
-->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	let labelId = $state("label-a");
	let showLabel = $state(true);
</script>

<Progress.Root value={40}>
	{#if showLabel}
		<Progress.Label id={labelId}>Upload progress</Progress.Label>
	{/if}
</Progress.Root>
<button type="button" onclick={() => (labelId = "label-b")}>Change id</button>
<button type="button" onclick={() => (showLabel = false)}>Remove label</button>
