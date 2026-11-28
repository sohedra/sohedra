<!-- A Switch.Root directly in a Fieldset.Root, with no Field around it. -->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<SwitchRoot name="a" style="display: inline-block; width: 16px; height: 16px" />
</Fieldset.Root>
