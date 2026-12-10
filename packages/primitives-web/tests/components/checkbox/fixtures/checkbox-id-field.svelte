<!--
  A checkbox with an optional `checkboxId` beside a Field.Label (`data-testid="label"`), keyed on
  `checkboxKey` so a change mounts a new checkbox, which the demo can't do; optionally rendered as a
  native `<button>`.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let {
		checkboxId,
		checkboxKey,
		nativeButton = false,
	}: { checkboxId?: string; checkboxKey?: string; nativeButton?: boolean } = $props();
</script>

<Field.Root>
	<Field.Label data-testid="label">Label</Field.Label>
	{#key checkboxKey}
		{#if nativeButton}
			<CheckboxRoot id={checkboxId} nativeButton>
				{#snippet render({ props })}
					<button {...props}></button>
				{/snippet}
			</CheckboxRoot>
		{:else}
			<CheckboxRoot id={checkboxId} />
		{/if}
	{/key}
</Field.Root>
