<!--
  A radio alone in a RadioGroup directly in a Fieldset.Root, with no Field around it, which the
  demo doesn't render. Sized so a real pointer can press it.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<RadioGroup name="a">
		<RadioRoot value="a" style="display: inline-block; width: 16px; height: 16px" />
	</RadioGroup>
</Fieldset.Root>
