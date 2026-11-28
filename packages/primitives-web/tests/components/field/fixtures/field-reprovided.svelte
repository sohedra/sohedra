<!--
  A field whose control gets equal props re-provided on every parent update (a fresh object per
  `{#each}` pass), which the demo's props objects can't do, with a probe counting the field's
  control attachments and focus changes.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import FieldContextProbe from "./field-context-probe.svelte";

	let { counts }: { counts: Record<string, number> } = $props();

	let tick = $state(0);
	const items = $derived([{ id: "only", name: "email", tick }]);
</script>

<Field.Root data-testid="root">
	<FieldContextProbe {counts} />
	{#each items as item (item.id)}
		<Field.Control data-testid="control" name={item.name} />
	{/each}
</Field.Root>
<button type="button" onclick={() => (tick += 1)}>rerender</button>
