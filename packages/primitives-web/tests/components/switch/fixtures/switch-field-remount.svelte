<!--
  A controlled switch in Field.Root (`data-testid="root"`), keyed on its value: "clear" remounts it
  unchecked, a remount switch-in-field can't make.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let unchecked = $state(false);
</script>

<Field.Root data-testid="root">
	{#key unchecked}
		<SwitchRoot checked={!unchecked} onCheckedChange={() => {}} />
	{/key}
	<button type="button" onclick={() => (unchecked = true)}>clear</button>
</Field.Root>
