<!--
  A checkbox in a Field.Item (`item`) with its own Field.Label ("Item label"), in a Field.Root: the
  item, not the field, labels it. Sized so a real pointer can press it.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";
	import { Field, type FieldItemProps } from "#lib/components/field/index.js";

	let {
		item = {},
		style = "display: inline-block; width: 16px; height: 16px",
		...rest
	}: { item?: FieldItemProps } & CheckboxRootProps = $props();
</script>

<Field.Root>
	<Field.Item {...item}>
		<CheckboxRoot {style} {...rest} />
		<Field.Label>Item label</Field.Label>
	</Field.Item>
</Field.Root>
