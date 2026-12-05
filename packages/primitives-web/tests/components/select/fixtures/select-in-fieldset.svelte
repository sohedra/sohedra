<!--
  The Select demo directly in a Fieldset.Root, with no Field around it.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";

	import SelectDemo from "./select-demo.svelte";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<SelectDemo />
</Fieldset.Root>
