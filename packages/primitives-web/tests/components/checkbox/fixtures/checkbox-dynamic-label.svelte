<!--
  A checkbox (`id="dynamic-label"`) in Field.Root with a label that mounts and unmounts, which the
  demo doesn't render: a native `<label>` linked with `for`, or a Field.Label.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let {
		labelType,
		ariaLabel,
		showLabel = true,
	}: { labelType: "native" | "Field.Label"; ariaLabel?: string; showLabel?: boolean } = $props();
</script>

<Field.Root>
	{#if showLabel}
		{#if labelType === "native"}
			<label for="dynamic-label">Associated label</label>
		{:else}
			<Field.Label>Associated label</Field.Label>
		{/if}
	{/if}
	<CheckboxRoot id="dynamic-label" aria-label={ariaLabel} />
</Field.Root>
