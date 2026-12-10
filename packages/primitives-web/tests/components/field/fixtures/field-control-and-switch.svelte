<!--
  A Field.Control (`data-testid="control"`) and, after "add switch", a Switch in one field: a second
  field-aware control the demo doesn't have.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let { validate }: { validate?: () => string | null } = $props();

	let showSwitch = $state(false);
</script>

<Field.Root data-testid="root" validationDebounceTime={100} validationMode="onChange" {validate}>
	<Field.Control data-testid="control" />
	{#if showSwitch}
		<SwitchRoot />
	{/if}
	<Field.Error data-testid="error" />
</Field.Root>
<button type="button" onclick={() => (showSwitch = true)}>add switch</button>
