<!--
  A checkbox bound to a `$state` of the fixture's own inside Field.Root, and a button outside the
  field that toggles the state ("Toggle externally"): the change comes from outside the checkbox.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";
	import { Field, type FieldRootProps } from "#lib/components/field/index.js";

	let { root = {}, ...rest }: { root?: FieldRootProps } & CheckboxRootProps = $props();

	let checked = $state(false);
</script>

<Field.Root {...root}>
	<CheckboxRoot bind:checked {...rest} />
</Field.Root>
<button type="button" onclick={() => (checked = !checked)}>Toggle externally</button>
