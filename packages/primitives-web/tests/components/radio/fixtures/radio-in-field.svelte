<!--
  A Radio.Root (value "a", `radio`) outside any group, inside a Field.Root (`data-testid="field"`):
  a radio alone holds its field's focus itself, which a group's radio leaves to the group.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let { radio = {} }: { radio?: Record<string, unknown> } = $props();
</script>

<Field.Root data-testid="field">
	<RadioRoot value="a" data-testid="radio" {...radio} />
</Field.Root>
