<!--
  `count` unlabelled checkboxes (`id="many-<index>"`), and a `data-testid="sink"` container the test
  adds nodes to: many controls watch the document for labels at once.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";

	let { count = 20 }: { count?: number } = $props();
</script>

{#each { length: count }, index (index)}
	<CheckboxRoot id={`many-${index}`} />
{/each}
<div data-testid="sink"></div>
