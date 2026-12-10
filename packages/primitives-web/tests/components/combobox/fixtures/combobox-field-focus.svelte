<!--
  The `Comboboxes` and `Triggers` (`[data-focused] without a blur event`): a Field.Root
  `field` around a combobox (`mounted`, `disabled`) holding only an Input `first`
  (`part: "input"`) or only a Trigger `trigger` (`part: "trigger"`, `triggerMounted`).
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		part,
		mounted = true,
		disabled = false,
		triggerMounted = true,
	}: {
		part: "input" | "trigger";
		mounted?: boolean;
		disabled?: boolean;
		triggerMounted?: boolean;
	} = $props();
</script>

<Field.Root data-testid="field">
	{#if mounted}
		<Combobox.Root {disabled}>
			{#if part === "input"}
				<Combobox.Input data-testid="first" />
			{:else if triggerMounted}
				<Combobox.Trigger data-testid="trigger" />
			{/if}
		</Combobox.Root>
	{/if}
</Field.Root>
