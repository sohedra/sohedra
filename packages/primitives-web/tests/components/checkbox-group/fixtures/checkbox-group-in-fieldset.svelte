<!--
  A CheckboxGroup of two checkboxes directly in a Fieldset.Root, with no Field around it, which the
  demo doesn't render. Sized so a real pointer can press them.
-->
<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
	const SIZED = "display: inline-block; width: 16px; height: 16px";
</script>

<Fieldset.Root {disabled}>
	<CheckboxGroup data-testid="group" defaultValue={["a"]}>
		<CheckboxRoot value="a" style={SIZED} data-testid="checkbox-a" />
		<CheckboxRoot value="b" style={SIZED} data-testid="checkbox-b" />
	</CheckboxGroup>
</Fieldset.Root>
