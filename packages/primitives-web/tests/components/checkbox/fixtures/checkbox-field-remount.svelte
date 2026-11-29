<!--
  A controlled checkbox in Field.Root (`data-testid="root"`), keyed on its value so "clear" mounts a
  new one unchecked, which the demo can't do.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let unchecked = $state(false);
</script>

<Field.Root data-testid="root">
	{#key unchecked}
		<CheckboxRoot checked={!unchecked} onCheckedChange={() => {}} />
	{/key}
	<button type="button" onclick={() => (unchecked = true)}>clear</button>
</Field.Root>
