<!--
  Three checkboxes with the same `aria-label`, each named another way, which the demo alone can't
  show: in a wrapping native label, in a wrapping Field.Label, and beside a native label linked
  with `for` (only when `sibling`).
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let {
		nativeLabel = "Native label",
		nativeAriaLabel,
		fieldLabel = "Field label",
		fieldAriaLabel,
		sibling = false,
	}: {
		nativeLabel?: string;
		nativeAriaLabel?: string;
		fieldLabel?: string;
		fieldAriaLabel?: string;
		sibling?: boolean;
	} = $props();
</script>

<label>
	<CheckboxRoot aria-label={nativeAriaLabel} />
	{nativeLabel}
</label>
<Field.Root>
	<Field.Label>
		<CheckboxRoot aria-label={fieldAriaLabel} />
		{fieldLabel}
	</Field.Label>
</Field.Root>
{#if sibling}
	<label for="blank-aria-label">Sibling label</label>
	<CheckboxRoot id="blank-aria-label" aria-label={nativeAriaLabel} />
{/if}
