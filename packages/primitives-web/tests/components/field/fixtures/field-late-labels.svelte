<!--
  A fieldset and a field whose Legend, Label, Description and Error appear with `shown`, inside a
  `<svelte:boundary>` that awaits `promise` (the demo has neither): they aren't in the document
  while the boundary shows its `pending` snippet. The Field's control is outside the boundary.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { promise, shown = false }: { promise: Promise<string>; shown?: boolean } = $props();
</script>

<Fieldset.Root data-testid="fieldset">
	<Field.Root invalid>
		<Field.Control data-testid="control" />
		{#if shown}
			<svelte:boundary>
				<Fieldset.Legend data-testid="legend">{await promise}</Fieldset.Legend>
				<Field.Label data-testid="label">{await promise}</Field.Label>
				<Field.Description data-testid="description">{await promise}</Field.Description>
				<Field.Error data-testid="error" match>{await promise}</Field.Error>
				{#snippet pending()}
					<p data-testid="pending">Loading</p>
				{/snippet}
			</svelte:boundary>
		{/if}
	</Field.Root>
</Fieldset.Root>
