<!--
  A checkbox directly in a Fieldset.Root, with no Field around it, which the demo doesn't render.
  Sized so a real pointer can press it.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<CheckboxRoot name="a" style="display: inline-block; width: 16px; height: 16px" />
</Fieldset.Root>
